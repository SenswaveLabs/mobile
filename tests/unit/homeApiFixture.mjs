/** Turns a home of the app into the body of GET v2/homes/{id}. */
export const homeResponse = ({ isOwner, canManage, dataSource, ...home }) => ({
    ...home,
    permissions: { owns: isOwner, manages: canManage ?? isOwner },
    dataSources: dataSource ? [{ id: dataSource.id, name: dataSource.name }] : [],
});

/** Answers the state request with a failure, so the test handles only homes. */
export const withoutSourceState = (get) => async (path, options) =>
    path.endsWith("/datasources")
        ? { isSuccess: false, statusCode: 404, response: null }
        : get(path, options);
