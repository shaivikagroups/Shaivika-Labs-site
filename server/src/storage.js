import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

const here = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(here, '..', 'uploads');

const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
export const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'lab-files';
const SIGNED_URL_SECONDS = Number(process.env.SUPABASE_SIGNED_URL_SECONDS || 60 * 60 * 24 * 7);

const bucket = process.env.S3_BUCKET;

/**
 * Driver order:
 *  1. STORAGE_PROVIDER, when set (local | s3 | supabase)
 *  2. Supabase Storage when the project URL and service key exist
 *  3. S3 when S3_BUCKET exists
 *  4. local disk
 */
function chooseDriver() {
  const wanted = (process.env.STORAGE_PROVIDER || '').toLowerCase();
  if (wanted) return wanted;
  if (SUPABASE_URL && SUPABASE_SERVICE_KEY) return 'supabase';
  if (bucket) return 's3';
  return 'local';
}

export const driver = chooseDriver();

let s3 = null;
function s3Client() {
  if (!s3) {
    s3 = new S3Client({
      region: process.env.S3_REGION || 'auto',
      endpoint: process.env.S3_ENDPOINT || undefined,
      forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
      },
    });
  }
  return s3;
}

let storageClient = null;
function supabaseStorage() {
  if (!storageClient) {
    storageClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return storageClient;
}

let bucketReady = false;
async function ensureBucket() {
  if (bucketReady) return;
  const client = supabaseStorage();
  const { data } = await client.storage.getBucket(BUCKET);
  if (!data) {
    const { error } = await client.storage.createBucket(BUCKET, { public: false });
    if (error && !/already exists/i.test(error.message)) {
      throw new Error(`Could not create the storage bucket "${BUCKET}": ${error.message}`);
    }
  }
  bucketReady = true;
}

async function supabaseUpload({ buffer, mimetype, key }) {
  await ensureBucket();
  const client = supabaseStorage();
  const { error } = await client.storage
    .from(BUCKET)
    .upload(key, buffer, { contentType: mimetype, upsert: true });
  if (error) throw new Error(`Upload failed: ${error.message}`);
  return { key, url: await supabaseUrl(key) };
}

async function supabaseUrl(key) {
  const client = supabaseStorage();
  const { data, error } = await client.storage.from(BUCKET).createSignedUrl(key, SIGNED_URL_SECONDS);
  if (error) return '';
  return data?.signedUrl || '';
}

/**
 * Saves a file and returns { key, url }.
 */
export async function saveFile({ buffer, filename, mimetype, key }) {
  if (driver === 'supabase') {
    return supabaseUpload({ buffer, mimetype, key });
  }

  if (driver === 's3') {
    if (!bucket) throw new Error('S3_BUCKET is not set.');
    await s3Client().send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: buffer,
        ContentType: mimetype,
      }),
    );
    const base = process.env.S3_PUBLIC_URL;
    const url = base
      ? `${base.replace(/\/$/, '')}/${key}`
      : await getSignedUrl(s3Client(), new GetObjectCommand({ Bucket: bucket, Key: key }), {
          expiresIn: 60 * 60 * 24 * 7,
        });
    return { key, url };
  }

  const target = path.join(UPLOAD_DIR, key);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, buffer);
  return { key, url: `/uploads/${key}` };
}

/**
 * Fresh link for a stored file. Supabase signed links expire, so the list
 * endpoint asks for a new one. Local files keep a stable path.
 */
export async function fileUrl(key) {
  if (driver === 'supabase') return supabaseUrl(key);
  if (driver === 's3') {
    if (process.env.S3_PUBLIC_URL) {
      return `${process.env.S3_PUBLIC_URL.replace(/\/$/, '')}/${key}`;
    }
    return getSignedUrl(s3Client(), new GetObjectCommand({ Bucket: bucket, Key: key }), {
      expiresIn: 60 * 60 * 24 * 7,
    });
  }
  return `/uploads/${key}`;
}

export async function removeFile(key) {
  if (driver === 'supabase') {
    await supabaseStorage().storage.from(BUCKET).remove([key]);
    return;
  }
  if (driver === 's3') {
    const { DeleteObjectCommand } = await import('@aws-sdk/client-s3');
    await s3Client().send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    return;
  }
  await fs.rm(path.join(UPLOAD_DIR, key), { force: true });
}
