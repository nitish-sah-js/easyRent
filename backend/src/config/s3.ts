import AWS from 'aws-sdk';
import { config } from './index';

const s3 = new AWS.S3({
  accessKeyId: config.aws.accessKeyId,
  secretAccessKey: config.aws.secretAccessKey,
  region: config.aws.region,
});

export const uploadToS3 = async (file: Buffer, fileName: string, mimeType: string): Promise<string> => {
  const params: AWS.S3.PutObjectRequest = {
    Bucket: config.aws.bucket,
    Key: fileName,
    Body: file,
    ContentType: mimeType,
  };

  const result = await s3.upload(params).promise();
  return result.Location;
};

export const deleteFromS3 = async (fileName: string): Promise<void> => {
  const params: AWS.S3.DeleteObjectRequest = {
    Bucket: config.aws.bucket,
    Key: fileName,
  };

  await s3.deleteObject(params).promise();
};

export default s3;