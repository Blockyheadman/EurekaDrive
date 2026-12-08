import { ErrorHandler } from "./error.js";

class ServerConnector {
    static readonly serverUrl: string = "https://eureka.izkuipers.nl/api";

    static async login(username: string, password: string) {
        try {
            const response = await axios.post(
                `${this.serverUrl}/auth/login`,
                toFormData({ username, password }),
                {
                    headers: { Authorization: `` },
                },
            );
            const token = response.data?.token;

            if (!token) return undefined;

            // save token here

            return response.data?.token as string;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e);
            return undefined;
        }
    }
}

export { ServerConnector };
