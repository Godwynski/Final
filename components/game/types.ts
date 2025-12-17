export interface DamagePayload {
    victimId: string;
    amount: number;
    attackerPos: { x: number; y: number; z: number }; // For directional damage indicator
}

export type GameState = {
    health: number;
    pos: { x: number, y: number, z: number };
    rot: number;
}
