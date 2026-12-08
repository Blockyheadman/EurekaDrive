import {
    AxiosErrorResponse,
    ExistingEurekaNote,
    ExistingEurekaUser,
    FolderRead,
} from "../types/app.js";
import { ErrorHandler } from "./error.js";
import EurekaDriveProcess from "./process.js";
import { Util } from "./util.js";

class ServerConnector {
    static readonly apiURL: string = "https://eureka.izkuipers.nl/api";
    private static axios: AxiosInstance = axios.create({
        baseURL: this.apiURL,
    });
    private static token?: string;
    private static proc?: EurekaDriveProcess;

    public static loadToken(app: EurekaDriveProcess) {
        this.proc = app;
        const token = app.getAppPreference("token");

        if (!(typeof token === "string")) {
            return;
        }

        if (!this.getUserInfo(token)) {
            console.error("invalid token! resetting");
            app.updateAppPreference("token", undefined);
            return;
        }

        this.token = token;

        return token;

        // this.token = token;
    }

    public static async getUserInfo(
        token = this.token,
    ): Promise<ExistingEurekaUser | undefined> {
        try {
            const response = await this.axios!.get(`/auth/user/info`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (response.status !== 200) throw "Token invalid";

            return response.data as ExistingEurekaUser;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e);
            return undefined;
        }
    }

    // #region LOGIN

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

            this.token = token;

            return response.data?.token as string;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e);
            return { code: 400, text: `${e}` };
        }
    }

    static async logout(token = this.token) {
        try {
            await this.axios!.post(`/auth/logout`, undefined, {
                headers: { Authorization: `Bearer ${token}` },
            });

            this.proc?.updateAppPreference("token", undefined);

            return true;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e);
            return false;
        }
    }

    // #endregion LOGIN

    // #region FOLDER

    static async readFolderByPath(path = "", token = this.token) {
        try {
            const response = await this.axios!.get(
                path
                    ? `/folders/read/path/${path}`.replaceAll("//", "/")
                    : `/folders/read/path`,
                { headers: { Authorization: `Bearer ${token}` } },
            );

            const data = response.data as FolderRead;

            data.folders = Util.sortByKey(data.folders, "name");
            data.notes = Util.sortByKey(data.notes, "name");

            return response.data as FolderRead;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e);
            return undefined;
        }
    }

    // #endregion FOLDER

    // #region NOTE

    static async readNote(
        id: string,
        token = this.token,
    ): Promise<ExistingEurekaNote | undefined> {
        try {
            const response = await this.axios!.get(`/notes/read/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            return response.data as ExistingEurekaNote;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e);
            return undefined;
        }
    }

    // #endregion NOTE
}

export { ServerConnector };
