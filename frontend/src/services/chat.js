import api from "./api";

export const getUsers = () =>
    api.get("/users/");

export const getUserByEmail = (email) =>
    api.get("/users/by-email", { params: { email } });

export const createConversation = (userId) =>
    api.post("/conversations/", {
        user_id: userId,
    });

export const getConversations = () =>
    api.get("/conversations/");

export const getMessages = (conversationId) =>
    api.get(
        `/conversations/${conversationId}/messages`
    );

export const getPublicKey = async (userId) => {

    const res = await api.get(
        `/users/${userId}/public-key`
    );

    return res.data.public_key;

};

export const sendMessage = (
    conversationId,
    payload,
) =>
    api.post(
        `/conversations/${conversationId}/messages`,
        payload,
    );

export const markConversationRead = (conversationId) =>
    api.post(`/conversations/${conversationId}/read`);

export const deleteMessage = (conversationId, messageId) =>
    api.delete(`/conversations/${conversationId}/messages/${messageId}`);

export const getFiles = (conversationId) =>
    api.get(`/conversations/${conversationId}/files`);

export const uploadFile = (conversationId, payload, onUploadProgress) =>
    api.post(`/conversations/${conversationId}/files`, payload, { onUploadProgress });

export const downloadEncryptedFile = (fileId) =>
    api.get(`/files/${fileId}/download`, { responseType: "arraybuffer" });
