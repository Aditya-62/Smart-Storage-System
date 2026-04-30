// Encrypt
export const encryptFile = async (file) => {
  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );

  const iv = crypto.getRandomValues(new Uint8Array(12));
  const buffer = await file.arrayBuffer();

  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    buffer
  );

  return { encrypted, key, iv };
};

// Decrypt
export const decryptFile = async (data, key, iv) => {
  return await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    data
  );
};