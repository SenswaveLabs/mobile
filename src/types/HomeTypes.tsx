export type HomeSharingDto = {
    sharingId: string;
    friendEmail: string;
    sharingType: string;
};

export const HomeRolesToName: Map<string, string> = new Map([
    ["Display", "Display and Act in Home"],
    ["Manage", "Display, Act and Manage Home"],
    ["Invalid", "Invalid Role"],
    ["", "Empty Role"],
]);
