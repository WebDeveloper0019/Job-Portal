const BACKEND_CANDIDATE_AVATAR_PATH = "/api/v1/candidate/avatar";
const FRONTEND_CANDIDATE_AVATAR_PROXY_PATH = "/api/proxy/candidate/avatar";

export const normalizeAvatarUrl = (avatar) =>
  avatar === BACKEND_CANDIDATE_AVATAR_PATH
    ? FRONTEND_CANDIDATE_AVATAR_PROXY_PATH
    : avatar;

export const normalizeUserAvatar = (user) =>
  user
    ? {
        ...user,
        avatar: normalizeAvatarUrl(user.avatar),
      }
    : null;
