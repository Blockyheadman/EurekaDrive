import { AxiosErrorResponse } from "../types/app.js";
import { ErrorHandler } from "./error.js";

class ServerConnector {
    static readonly apiURL: string = "https://eureka.izkuipers.nl/api";
    private static axios: AxiosInstance = axios.create({
        baseURL: this.apiURL,
    });

    static async login(
        username: string,
        password: string,
    ): Promise<string | AxiosErrorResponse> {
        try {
            const response = await this.axios.post(
                `/auth/login`,
                axios.toFormData({ username, password }),
                {
                    headers: { Authorization: `` },
                },
            );
            const token = response.data?.token;

            if (!token)
                return { code: response.status, text: response.statusText };

            return response.data?.token as string;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e);
            return { code: 400, text: `${e}` };
        }
    }
}

export { ServerConnector };
