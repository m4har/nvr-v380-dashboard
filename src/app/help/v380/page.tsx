import { AppShell } from "@/components/app-shell";

export default function V380HelpPage() {
  return (
    <AppShell>
      <article className="max-w-[65ch] text-sm leading-relaxed text-zinc-300">
        <h1 className="mb-4 text-2xl font-medium tracking-tight text-zinc-100">Enable RTSP on V380</h1>
        <p className="mb-4">
          V380 cameras ship with RTSP and ONVIF off. Recording to this server does not use the SD card, but you need one
          once to unlock RTSP.
        </p>
        <ol className="mb-6 list-decimal space-y-2 pl-5">
          <li>Format a microSD card FAT32. Create a file named ceshi.ini in the root (not in a folder).</li>
          <li>
            File contents:
            <pre className="mt-2 overflow-x-auto rounded-[8px] bg-zinc-900 p-3 num text-zinc-200">{`[CONST_PARAM]
rtsp=1
rtsp_enable=1
rtsp_ctrl=1
rtsp_port=554
rtsp_auth_skip=1

onvif=1
onvif_enable=1

advanced_mode=1`}</pre>
          </li>
          <li>Power off the camera, insert the card, power on, wait two to five minutes, then reboot once.</li>
          <li>Remove the card. On some firmware, also turn ONVIF on in the V380 app under Advanced settings.</li>
          <li>On Cameras, enter the LAN IP. ONVIF port stays 8899 on this firmware. Test connection reads ONVIF profiles, then common RTSP paths. Save records Main and uses Preview on the live grid.</li>
        </ol>
        <h2 className="mb-2 text-lg font-medium text-zinc-100">What you should expect</h2>
        <ul className="mb-6 list-disc space-y-2 pl-5">
          <li>
            Typical paths: /live/ch00_0 (Main, 1920×2160 stitched frame), /live/ch00_1 (Preview, 640×720). Do not save
            /live/ch01_0 as a second Channel — this firmware already combines both sensors into Main.
          </li>
          <li>
            Test connection uses ONVIF on 8899 (then 8080 if 8899 is closed). MediaMTX records every RTSP track,
            including AAC, when the camera puts audio on the session. This firmware advertises AAC and a mic on ONVIF
            but still sends video-only RTSP, so the live tile shows no-audio. That is the camera, not a missing NVR
            setting.
          </li>
          <li>
            Channel detail shows a PTZ pad when ONVIF reports a PTZ node (hold arrows to move, release to stop).
            This V380 firmware advertises PTZ even when the housing has no motors. That is digital PTZ if the picture
            does not pan.
          </li>
          <li>
            Prefer H.264 in the V380 app (Video / Encoding / Main stream). Live and rewind need H.264. After you
            switch, open the channel Config, set Video codec to H.264, and Save.
          </li>
        </ul>
        <p>
          Confirm port 554 is open on the camera LAN address before blaming the dashboard. VLC on the same network is a
          useful check: rtsp://USER:PASS@CAMERA_IP:554/live/ch00_0
        </p>
      </article>
    </AppShell>
  );
}
