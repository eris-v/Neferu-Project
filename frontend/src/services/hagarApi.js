import { request } from "./http";

export const getPostComments = (postId) =>
  request(`/comments/post/${postId}`);

export const createComment = (postId, { content, parentComment = null }) =>
  request(`/comments/post/${postId}`, {
    method: "POST",
    body: { content, parentComment },
  });

export const updateComment = (commentId, { content }) =>
  request(`/comments/${commentId}`, {
    method: "PUT",
    body: { content },
  });

export const deleteComment = (commentId) =>
  request(`/comments/${commentId}`, { method: "DELETE" });

export const moderateDeletePost = (postId) =>
  request(`/moderation/posts/${postId}`, { method: "DELETE" });

export const moderateDeleteComment = (commentId) =>
  request(`/moderation/comments/${commentId}`, { method: "DELETE" });

export const listChatRooms = () => request("/chat/rooms");

export const createChatRoom = ({
  name = "",
  memberIds = [],
  memberUsernames = [],
  communityId = null,
  isGroup = false,
}) =>
  request("/chat/rooms", {
    method: "POST",
    body: { name, memberIds, memberUsernames, communityId, isGroup },
  });

export const addChatRoomMembers = (
  roomId,
  { memberIds = [], memberUsernames = [] }
) =>
  request(`/chat/rooms/${roomId}/members`, {
    method: "POST",
    body: { memberIds, memberUsernames },
  });

export const leaveChatRoom = (roomId) =>
  request(`/chat/rooms/${roomId}/leave`, { method: "DELETE" });

export const listChatMessages = (roomId, limit = 80) =>
  request(`/chat/rooms/${roomId}/messages?limit=${limit}`);

export const sendChatMessage = (roomId, body) =>
  request(`/chat/rooms/${roomId}/messages`, {
    method: "POST",
    body: { body },
  });
