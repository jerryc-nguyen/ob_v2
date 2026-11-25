import { axiosClient } from "@common/api/axiosClient";
import type { ApiResponse } from "@common/types/api";
import type { AuthSessionResponse, UserProfile } from "../types";

export const authApi = {
  devLogin: async (email: string, name?: string) => {
    const res = await axiosClient.post<ApiResponse<AuthSessionResponse>>("/auth/dev_login", { email, name });
    return res.data;
  },
  oauthLogin: async (payload: { provider: string; uid: string; email?: string; name?: string; avatar?: string }) => {
    const res = await axiosClient.post<ApiResponse<AuthSessionResponse>>("/auth/oauth", payload);
    return res.data;
  },
  getProfile: async () => {
    const res = await axiosClient.get<ApiResponse<UserProfile>>("/auth/profile");
    return res.data;
  },
};
