import api from "./api";

export const register = (data) =>
    api.post("/auth/register", data);

export const login = (data) =>
    api.post("/auth/login", data);

export const getUsers = () =>
    api.get("/users");

export const uploadPublicKey = (keyBackup) =>
    api.post("/users/public-key", keyBackup);

export const getMyKey = () =>
    api.get("/users/me/key");

export const deleteMyAccount = (password) =>
    api.delete("/users/me", { data: { password } });

export const getPublicKey = (userId) =>
    api.get(`/users/${userId}/public-key`);
