import { request } from "./http";

export const checkHealth = () => request("/health");

export const registerUser = ({ username, email, password }) =>
  request("/auth/register", {
    method: "POST",
    body: { username, email, password },
  });

export const loginUser = ({ email, password }) =>
  request("/auth/login", {
    method: "POST",
    body: { email, password },
  });

export const getCurrentUser = () => request("/auth/me");

export const beginTwoFactorSetup = () =>
  request("/auth/2fa/setup", { method: "POST" });

export const confirmTwoFactorSetup = (code) =>
  request("/auth/2fa/confirm-setup", {
    method: "POST",
    body: { code },
  });

export const disableTwoFactor = (password) =>
  request("/auth/2fa/disable", {
    method: "POST",
    body: { password },
  });

export const verifyTwoFactorLogin = ({ challengeToken, code }) =>
  request("/auth/2fa/verify", {
    method: "POST",
    body: { challengeToken, code },
  });

export const getUserProfile = (username) =>
  request(`/users/${encodeURIComponent(username)}`);

export const updateMyProfile = ({ bio, avatar, avatarFile }) => {
  if (avatarFile) {
    const formData = new FormData();
    if (bio !== undefined) formData.append("bio", bio);
    formData.append("avatar", avatarFile);

    return request("/users/me", {
      method: "PUT",
      body: formData,
    });
  }

  return request("/users/me", {
    method: "PUT",
    body: { bio, avatar },
  });
};

export const searchUsers = (query) =>
  request(`/users/search?q=${encodeURIComponent(query)}`);

export const getCommunities = () => request("/communities");

export const createCommunity = ({ name, description }) =>
  request("/communities", {
    method: "POST",
    body: { name, description },
  });

export const getCommunityByName = (name) =>
  request(`/communities/${encodeURIComponent(name)}`);

export const searchCommunities = (query) =>
  request(`/communities/search?q=${encodeURIComponent(query)}`);

export const joinCommunity = (communityId) =>
  request(`/communities/${communityId}/join`, { method: "POST" });

export const leaveCommunity = (communityId) =>
  request(`/communities/${communityId}/leave`, { method: "DELETE" });
