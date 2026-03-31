import PusherServer from "pusher";
import PusherClient from "pusher-js";

const appId = process.env.PUSHER_APP_ID;
const key = process.env.NEXT_PUBLIC_PUSHER_APP_KEY;
const secret = process.env.PUSHER_SECRET;
const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER;

const hasServerConfig = Boolean(appId && key && secret && cluster);
const hasClientConfig = Boolean(key && cluster);

const noopChannel = {
  bind: () => undefined,
  unbind_all: () => undefined,
};

export const pusherServer = hasServerConfig
  ? new PusherServer({
      appId: appId as string,
      key: key as string,
      secret: secret as string,
      cluster: cluster as string,
      useTLS: true,
    })
  : ({
      trigger: async () => new Response(null, { status: 200 }),
    } as unknown as Pick<PusherServer, "trigger">);

export const pusherClient = hasClientConfig
  ? new PusherClient(key as string, { cluster: cluster as string })
  : ({
      subscribe: () => noopChannel,
      unsubscribe: () => undefined,
    } as unknown as Pick<PusherClient, "subscribe" | "unsubscribe">);
