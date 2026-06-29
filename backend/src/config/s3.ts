import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { config } from './index';

const s3 = new S3Client({
  region: config.aws.region,
  // Custom endpoint + path-style for S3-compatible providers (e.g. Supabase Storage).
  endpoint: config.aws.endpoint || undefined,
  forcePathStyle: Boolean(config.aws.endpoint),
  credentials: {
    accessKeyId: config.aws.accessKeyId,
    secretAccessKey: config.aws.secretAccessKey,
  },
});

const SIGNED_URL_TTL_SECONDS = 60 * 60 * 24; // 24 hours

// Upload and return the stored object KEY. For private buckets the public URL is
// not accessible, so callers generate a signed URL at read time instead.
export const uploadToS3 = async (file: Buffer, key: string, mimeType: string): Promise<string> => {
  await s3.send(
    new PutObjectCommand({
      Bucket: config.aws.bucket,
      Key: key,
      Body: file,
      ContentType: mimeType,
    })
  );

  return key;
};

// Generate a time-limited signed URL to read a private object.
export const getSignedDownloadUrl = async (
  key: string,
  expiresIn: number = SIGNED_URL_TTL_SECONDS
): Promise<string> => getSignedUrl(s3, new GetObjectCommand({ Bucket: config.aws.bucket, Key: key }), { expiresIn });

export const deleteFromS3 = async (key: string): Promise<void> => {
  await s3.send(
    new DeleteObjectCommand({
      Bucket: config.aws.bucket,
      Key: key,
    })
  );
};

export default s3;
