import { api, tokens, API } from './api';

/** Read duration (seconds) of a local video file in the browser. */
export function videoDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.onloadedmetadata = () => { URL.revokeObjectURL(v.src); resolve(Math.round(v.duration) || 0); };
    v.onerror = () => resolve(0);
    v.src = URL.createObjectURL(file);
  });
}

/**
 * Upload a file via the API's storage layer:
 *  - S3 mode: PUT straight to the presigned URL
 *  - local mode (dev): multipart POST to the API
 * Resolves to the public URL.
 */
export async function uploadFile(file: File, kind: 'video' | 'image', onProgress?: (pct: number) => void): Promise<string> {
  const presign = await api('/admin/uploads/presign', { method: 'POST', body: JSON.stringify({ kind, filename: file.name, contentType: file.type || 'application/octet-stream' }) });
  const token = tokens.get()?.accessToken; // fresh: api() above refreshes if expired

  return new Promise<string>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => reject(new Error('Upload failed (network/CORS)'));
    if (presign.mode === 's3') {
      xhr.open('PUT', presign.uploadUrl);
      for (const [k, v] of Object.entries(presign.headers ?? {})) xhr.setRequestHeader(k, v as string);
      xhr.onload = () => (xhr.status < 300 ? resolve(presign.publicUrl) : reject(new Error(`Upload failed (${xhr.status})`)));
      xhr.send(file);
    } else {
      xhr.open('POST', presign.uploadUrl.startsWith('http') ? presign.uploadUrl : API + presign.uploadUrl);
      xhr.setRequestHeader('authorization', `Bearer ${token}`);
      xhr.onload = () => {
        if (xhr.status >= 300) return reject(new Error(`Upload failed (${xhr.status})`));
        resolve(JSON.parse(xhr.responseText).url);
      };
      const fd = new FormData();
      fd.append('file', file);
      xhr.send(fd);
    }
  });
}
