import { request } from "./http";

export const getHomeFeed = ({ page = 1, limit = 10, sort = "new" } = {}) =>
  request(`/posts/feed?page=${page}&limit=${limit}&sort=${sort}`);

export const getCommunityPosts = (
  communityId,
  { page = 1, limit = 10, sort = "new" } = {}
) =>
  request(
    `/posts/community/${communityId}?page=${page}&limit=${limit}&sort=${sort}`
  );

export const createPost = ({
  title,
  content,
  image,
  imageFile,
  communityId,
}) => {
  if (imageFile) {
    const formData = new FormData();
    formData.append("title", title);
    formData.append("content", content || "");
    formData.append("communityId", communityId);
    formData.append("image", imageFile);

    return request("/posts", {
      method: "POST",
      body: formData,
    });
  }

  return request("/posts", {
    method: "POST",
    body: { title, content, image, communityId },
  });
};

export const getPostById = (postId) => request(`/posts/${postId}`);

export const updatePost = (postId, { title, content, image, imageFile }) => {
  if (imageFile) {
    const formData = new FormData();
    if (title !== undefined) formData.append("title", title);
    if (content !== undefined) formData.append("content", content);
    formData.append("image", imageFile);

    return request(`/posts/${postId}`, {
      method: "PUT",
      body: formData,
    });
  }

  return request(`/posts/${postId}`, {
    method: "PUT",
    body: { title, content, image },
  });
};

export const deletePost = (postId) =>
  request(`/posts/${postId}`, { method: "DELETE" });

export const summarizePost = (postId) =>
  request(`/posts/${postId}/summarize`, { method: "POST" });

export const voteOnPost = (postId, value) =>
  request(`/votes/${postId}`, {
    method: "POST",
    body: { value },
  });
