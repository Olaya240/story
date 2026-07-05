export type StorageUpload = {
  buffer: Buffer;
  filename: string;
  mimeType: string;
  folder: string;
};

export type StoredFile = {
  url: string;
  providerKey: string;
  mimeType: string;
  size: number;
};

export interface StorageProvider {
  upload(file: StorageUpload): Promise<StoredFile>;
  delete(providerKey: string): Promise<void>;
}
