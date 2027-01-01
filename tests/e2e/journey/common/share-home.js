// Gives the friend account access to the home of the journey, as Display.
const call = (method, path, token, body) => {
    const response = http.request(MAESTRO_API + path, {
        method,
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: body && JSON.stringify(body),
    });
    if (!response.ok) throw new Error(method + " " + path + " failed: " + response.status);
    return response.body ? json(response.body) : undefined;
};
const signIn = (email, password) =>
    call("POST", "v1/auth/login", "", { email: email, password: password }).accessToken;

const owner = signIn(MAESTRO_USER_EMAIL, MAESTRO_USER_PASSWORD);
const friend = signIn(MAESTRO_FRIEND_EMAIL, MAESTRO_FRIEND_PASSWORD);
const homes = call("GET", "v2/homes?page=1&size=10", owner).items;
const home = homes.find((item) => item.name.startsWith("E2E "));
const invitation = call("POST", "v1/homes/sharings", owner, {
    homeId: home.id,
    friendEmail: MAESTRO_FRIEND_EMAIL,
    sharingType: "Display",
});
call("PUT", "v1/homes/sharings", friend, { password: invitation.password });
