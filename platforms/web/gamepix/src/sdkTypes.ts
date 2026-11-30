export type GamePixAuth = Readonly<{
  success: boolean; code: number;
  user?: Readonly<{id: string; displayName?: string; username?: string; avatar?: string; guest?: boolean}> | null;
  token?: string | null; expiresAt?: number | null;
}>;
export type GamePixResult = Readonly<{success: boolean; code: number}>;
export type GamePixInviteParams = Readonly<Record<string, string | number | boolean>>;
export type GamePixFriend = Readonly<{id: string; displayName?: string; username?: string; avatar?: string;
  isOnline: boolean; isInThisGame: boolean; isJoinable: boolean}>;
export type GamePixRuntime = Readonly<{
  lifecycle: Readonly<{loading(percentage: number): number | string; loaded(): Promise<unknown>; gameStart(): boolean}>;
  events: Readonly<{
    on(event: "pause" | "resume", callback: () => void): () => void;
    on(event: "authChanged", callback: (auth: GamePixAuth) => void): () => void;
  }>;
  ads: Readonly<{interstitial(): Promise<Readonly<{success: boolean; message?: string}>>;
    reward(): Promise<Readonly<{success: boolean; message?: string}>>}>;
  happyMoment(type?: string): void;
  sadMoment(type?: string): null;
  lang(): string;
  user: Readonly<{
    getUser(): Promise<GamePixAuth>;
    requestLogin(): Promise<GamePixAuth>;
    showBackpack(): Promise<GamePixResult>;
    getFriends(): Promise<GamePixResult & Readonly<{friends: readonly GamePixFriend[]}>>;
  }>;
  multiplayer: Readonly<{
    inviteParams: unknown;
    isInstantMultiplayer: boolean;
    updateRoom(room: Readonly<{roomId?: string; isJoinable?: boolean; inviteParams?: GamePixInviteParams}>): void;
    leftRoom(): void;
    addJoinRoomListener(callback: (params: unknown) => void): void;
    removeJoinRoomListener(callback: (params: unknown) => void): void;
    inviteLink(params: GamePixInviteParams): Promise<GamePixResult & Readonly<{url?: string}>>;
    showInvite(): Promise<GamePixResult>;
    joinFriend(friendId: string): Promise<GamePixResult>;
  }>;
}>;

declare global {
  interface Window {
    GamePix?: GamePixRuntime;
    GamePixConfig?: Readonly<{lifecycle: "manual"}>;
  }
}
