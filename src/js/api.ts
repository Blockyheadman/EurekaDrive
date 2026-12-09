import type {
    AxiosErrorResponse,
    ExistingEurekaNote,
    ExistingEurekaUser,
    FolderRead,
} from "../types/app.js";
import type EurekaDriveProcess from "./process.js";
import { ErrorHandler } from "./error.js";
import { Util } from "./util.js";

class ServerConnector {
    readonly apiURL: string = "https://eureka.izkuipers.nl/api";
    private axios: AxiosInstance = axios.create({
        baseURL: this.apiURL,
    });
    private app: EurekaDriveProcess;

    constructor(app: EurekaDriveProcess) {
        this.app = app;
    }

    public getToken() {
        const token = this.app.getAppPreference("token");

        if (!(typeof token === "string")) {
            return;
        }

        if (!this.getUserInfo(token)) {
            console.error("invalid token! resetting");
            this.app.updateAppPreference("token", undefined);
            return;
        }

        return token;
    }

    public async loggedIn() {
        const token = this.getToken();
        if (!token) return false;

        const userInfo = await this.getUserInfo(token);
        if (!userInfo) return false;

        return true;
    }

    public async getUserInfo(
        token = this.getToken(),
    ): Promise<ExistingEurekaUser | undefined> {
        try {
            if (!token) throw new Error("Empty token");

            const response = await this.axios.get(`/auth/user/info`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            if (response.status !== 200) throw "Token invalid";

            return response.data as ExistingEurekaUser;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e, this);
            return undefined;
        }
    }

    // #region LOGIN

    async login(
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
            ErrorHandler.globalErrorHandler(e, this);
            return { code: 400, text: `${e}` };
        }
    }

    async logout(token = this.getToken()) {
        try {
            await this.axios.post(
                `/auth/logout`,
                {},
                {
                    headers: { Authorization: `Bearer ${token}` },
                },
            );

            this.app?.updateAppPreference("token", undefined);

            return true;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e, this);
            return false;
        }
    }

    // #endregion LOGIN

    // #region FOLDER

    async createFolder(path: string, token = this.getToken()) {
        try {
            const response = await this.axios.post(
                `/folders/create/${path}`,
                {},
                {
                    headers: { Authorization: `Bearer ${token}` },
                },
            );

            return response.status === 200;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e, this);
            return false;
        }
    }

    async deleteFolder(id: string, token = this.getToken()) {
        try {
            const response = await this.axios.delete(`/folders/delete/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            return response.status === 200;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e, this);
            return false;
        }
    }

    async readFolderByPath(path = "", token = this.getToken()) {
        try {
            const response = await this.axios.get(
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
            ErrorHandler.globalErrorHandler(e, this);
            return undefined;
        }
    }

    // #endregion FOLDER

    // #region NOTE

    async createNote(
        name: string,
        data: string,
        folderId?: string,
        token = this.getToken(),
    ) {
        try {
            const response = await this.axios.post(
                `/notes`,
                axios.toFormData({ name, data, folderId }),
                { headers: { Authorization: `Bearer ${token}` } },
            );

            return response.data as ExistingEurekaNote;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e, this);
            return undefined;
        }
    }

    async deleteNote(id: string, token = this.getToken()): Promise<boolean> {
        try {
            const response = await this.axios.delete(`/notes/delete/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            return response.status === 200;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e, this);
            return false;
        }
    }

    async writeNote(
        id: string,
        data: string,
        token = this.getToken(),
    ): Promise<boolean> {
        try {
            const response = await this.axios.put(
                `/notes/write/${id}`,
                axios.toFormData({ data }),
                { headers: { Authorization: `Bearer ${token}` } },
            );

            return response.status === 200;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e, this);
            return false;
        }
    }

    async readNote(
        id: string,
        token = this.getToken(),
    ): Promise<ExistingEurekaNote | undefined> {
        try {
            const response = await this.axios.get(`/notes/read/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            return response.data as ExistingEurekaNote;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e, this);
            return undefined;
        }
    }

    // #endregion NOTE
}

export { ServerConnector };
