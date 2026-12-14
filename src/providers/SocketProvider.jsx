"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import useSocketStore from "../store/useSocketStore";
import { useAuth } from "@/features/auth/context/AuthContext";
import { RESULT_QUERY_KEYS } from "../features/result/constants";
import { CANDIDATE_QUERY_KEYS } from "../features/candidate/constants";
import { HIRING_QUERY_KEYS } from "../features/hiring/constants";
import { SUPPORT_QUERY_KEYS } from "../features/support";

const getCleanSocketUrl = () => {
  const envSocket = process.env.NEXT_PUBLIC_SOCKET_URL;
  if (envSocket) return envSocket;
  const envApiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (envApiUrl) return envApiUrl;
  const envBase = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (envBase) {
    try {
      const parsed = new URL(envBase);
      return `${parsed.protocol}//${parsed.host}`;
    } catch {
      return envBase.replace(/\/api\/v1\/?$/, "");
    }
  }
  return "http://localhost:5000";
};

const SOCKET_URL = getCleanSocketUrl();

export function SocketProvider({ children }) {
  const queryClient = useQueryClient();
  const { setSocket, setConnected } = useSocketStore();

  const { token: accessToken, isAuthenticated } = useAuth();

  useEffect(() => {
    const tokenToUse =
      accessToken ||
      (typeof window !== "undefined"
        ? localStorage.getItem("hirequest_token") ||
          localStorage.getItem("token") ||
          localStorage.getItem("accessToken") ||
          localStorage.getItem("jwt")
        : null);

    // Do not download socket.io-client or open sockets on public/unauthenticated routes
    if (!isAuthenticated && !tokenToUse) {
      setConnected(false);
      setSocket(null);
      return;
    }

    let cancelled = false;
    let socketInstance = null;

    const connectSocket = async () => {
      const { io } = await import("socket.io-client");
      if (cancelled) return;

      socketInstance = io(SOCKET_URL, {
        auth: {
          token: tokenToUse || "",
        },
        withCredentials: true,
        transports: ["websocket", "polling"],
      });

      socketInstance.on("connect", () => {
        setConnected(true);
        setSocket(socketInstance);
      });

      socketInstance.on("disconnect", () => {
        setConnected(false);
      });

      // ==========================================
      // Event Listeners
      // ==========================================

      socketInstance.on("GAME_STATUS_UPDATED", (data) => {
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("GAME_STATUS_UPDATED", { detail: data }));
        }
        queryClient.invalidateQueries({ queryKey: ["games"] });
      });

      socketInstance.on("ATTEMPT_STARTED", (data) => {
        // Refresh assessment results table
        if (data?.assessmentId) {
          queryClient.invalidateQueries({ queryKey: RESULT_QUERY_KEYS?.assessment ? RESULT_QUERY_KEYS.assessment(data.assessmentId) : ["results", data.assessmentId] });
        }
      });

      socketInstance.on("ASSESSMENT_SUBMITTED", (data) => {
        if (data?.assessmentId) {
          queryClient.invalidateQueries({ queryKey: RESULT_QUERY_KEYS?.assessment ? RESULT_QUERY_KEYS.assessment(data.assessmentId) : ["results", data.assessmentId] });
        }
        queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      });

      socketInstance.on("NEW_JOB_APPLICATION", (data) => {
        if (data?.jobId) {
          queryClient.invalidateQueries({ queryKey: HIRING_QUERY_KEYS?.candidates ? HIRING_QUERY_KEYS.candidates(data.jobId) : ["hiring", "candidates", data.jobId] });
        }
      });

      socketInstance.on("COMPANY_MEMBER_JOINED", (data) => {
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("COMPANY_MEMBER_JOINED"));
          window.dispatchEvent(new Event("companyMemberJoined"));
        }
        queryClient.invalidateQueries({ queryKey: ["company"] });
      });

      socketInstance.on("SUPPORT_TICKET_CREATED", () => {
        queryClient.invalidateQueries({ queryKey: SUPPORT_QUERY_KEYS.all });
      });

      socketInstance.on("SUPPORT_TICKET_UPDATED", () => {
        queryClient.invalidateQueries({ queryKey: SUPPORT_QUERY_KEYS.all });
      });
    };

    connectSocket();

    return () => {
      cancelled = true;
      if (socketInstance) {
        socketInstance.off("connect");
        socketInstance.off("disconnect");
        socketInstance.off("GAME_STATUS_UPDATED");
        socketInstance.off("ATTEMPT_STARTED");
        socketInstance.off("ASSESSMENT_SUBMITTED");
        socketInstance.off("NEW_JOB_APPLICATION");
        socketInstance.off("COMPANY_MEMBER_JOINED");
        socketInstance.off("SUPPORT_TICKET_CREATED");
        socketInstance.off("SUPPORT_TICKET_UPDATED");
        socketInstance.disconnect();
      }
    };
  }, [accessToken, isAuthenticated, queryClient, setSocket, setConnected]);

  return <>{children}</>;
}
