export async function generateAESKey() {

    return await crypto.subtle.generateKey(
        {
            name: "AES-GCM",
            length: 256,
        },
        true,
        [
            "encrypt",
            "decrypt",
        ],
    );

}

export async function encryptAES(
    data,
    key,
) {

    const iv = crypto.getRandomValues(
        new Uint8Array(12),
    );

    const encoded = new TextEncoder().encode(
        data,
    );

    const encrypted =
        await crypto.subtle.encrypt(
            {
                name: "AES-GCM",
                iv,
            },
            key,
            encoded,
        );

    return {
        ciphertext: encrypted,
        iv,
    };

}

export async function decryptAES(
    ciphertext,
    iv,
    key,
) {

    const decrypted =
        await crypto.subtle.decrypt(
            {
                name: "AES-GCM",
                iv,
            },
            key,
            ciphertext,
        );

    return new TextDecoder().decode(
        decrypted,
    );

}