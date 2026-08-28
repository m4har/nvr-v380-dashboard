"use client";

import { useEffect, useRef, useState } from "react";
import { CircleNotch } from "@phosphor-icons/react";

export function WebrtcPlayer({
  channelId,
  offline,
  preview,
}: {
  channelId: string;
  offline?: boolean;
  preview?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<"connecting" | "playing" | "error">(
    offline ? "error" : "connecting",
  );

  useEffect(() => {
    if (offline) {
      setStatus("error");
      return;
    }
    const video = ref.current;
    if (!video) return;
    setStatus("connecting");
    const pc = new RTCPeerConnection({ iceServers: [] });
    pc.addTransceiver("video", { direction: "recvonly" });
    pc.addTransceiver("audio", { direction: "recvonly" });
    const stream = new MediaStream();
    video.srcObject = stream;
    pc.ontrack = (ev) => {
      ev.streams[0]?.getTracks().forEach((t) => stream.addTrack(t));
      if (!ev.streams[0]) stream.addTrack(ev.track);
      setStatus("playing");
      video.play().catch(() => {});
    };

    let cancelled = false;
    (async () => {
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await new Promise<void>((resolve) => {
          if (pc.iceGatheringState === "complete") {
            resolve();
            return;
          }
          const t = setTimeout(() => resolve(), 1500);
          pc.onicegatheringstatechange = () => {
            if (pc.iceGatheringState === "complete") {
              clearTimeout(t);
              resolve();
            }
          };
        });
        if (cancelled || !pc.localDescription?.sdp) return;
        const res = await fetch(
          `/api/channels/${channelId}/whep${preview ? "?preview=1" : ""}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/sdp" },
            body: pc.localDescription.sdp,
          },
        );
        if (!res.ok || cancelled) {
          if (!cancelled) setStatus("error");
          return;
        }
        const answer = await res.text();
        await pc.setRemoteDescription({ type: "answer", sdp: answer });
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
      pc.close();
      video.srcObject = null;
    };
  }, [channelId, offline, preview]);

  if (offline) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-zinc-950 text-sm text-zinc-500">
        Offline
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-zinc-950">
      <video
        ref={ref}
        className="h-full w-full bg-black object-contain"
        autoPlay
        playsInline
        muted
      />
      {status === "connecting" ? (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-950">
          <CircleNotch className="size-6 animate-spin text-zinc-400" weight="bold" />
        </div>
      ) : null}
      {status === "error" ? (
        <div className="absolute inset-0 flex items-center justify-center bg-zinc-950 text-sm text-zinc-500">
          Live view failed
        </div>
      ) : null}
    </div>
  );
}
