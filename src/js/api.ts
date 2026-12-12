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
    private isReady: boolean = false;
    private isLoggedIn: boolean = false;

    constructor(app: EurekaDriveProcess) {
        this.app = app;
    }

    public async setup(): Promise<boolean> {
        const userInfo = await this.getUserInfo();
        if (userInfo) {
            this.isLoggedIn = true;
        }

        this.isReady = true;
        return true;
    }

    public getUserPrefToken() {
        const token = this.app.getAppPreference("token");

        if (token === undefined || !(typeof token === "string")) {
            return;
        }

        return token;
    }

    public loggedIn() {
        return this.isLoggedIn;
    }

    public async getUserInfo(
        token = this.getUserPrefToken(),
    ): Promise<ExistingEurekaUser | undefined> {
        if (!this.isReady) return;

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
        if (!this.isReady)
            return { code: 400, text: `ServerConnector not setup yet.` };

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

            this.isLoggedIn = true;

            return response.data?.token as string;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e, this);
            return { code: 400, text: `${e}` };
        }
    }

    async logout(token = this.getUserPrefToken()): Promise<boolean> {
        if (!this.isReady) return false;

        try {
            this.isLoggedIn = false;
            this.app.updateAppPreference("token", undefined);

            if (!token) throw new Error("Empty token");

            await this.axios.post(
                `/auth/logout`,
                {},
                {
                    headers: { Authorization: `Bearer ${token}` },
                },
            );

            return true;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e, this);
            return false;
        }
    }

    // #endregion LOGIN

    // #region FOLDER

    async createFolder(
        path: string,
        token = this.getUserPrefToken(),
    ): Promise<boolean> {
        if (!this.isReady) return false;

        try {
            if (!token) throw new Error("Empty token");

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

    async deleteFolder(
        id: string,
        token = this.getUserPrefToken(),
    ): Promise<boolean> {
        if (!this.isReady) return false;

        try {
            if (!token) throw new Error("Empty token");

            const response = await this.axios.delete(`/folders/delete/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            return response.status === 200;
        } catch (e) {
            ErrorHandler.globalErrorHandler(e, this);
            return false;
        }
    }

    async readFolderByPath(
        path = "",
        token = this.getUserPrefToken(),
    ): Promise<FolderRead | undefined> {
        if (!this.isReady) return;

        try {
            if (!token) throw new Error("Empty token");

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
        token = this.getUserPrefToken(),
    ): Promise<ExistingEurekaNote | undefined> {
        if (!this.isReady) return;

        try {
            if (!token) throw new Error("Empty token");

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

    async deleteNote(
        id: string,
        token = this.getUserPrefToken(),
    ): Promise<boolean> {
        if (!this.isReady) return false;

        try {
            if (!token) throw new Error("Empty token");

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
        token = this.getUserPrefToken(),
    ): Promise<boolean> {
        if (!this.isReady) return false;

        try {
            if (!token) throw new Error("Empty token");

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
        token = this.getUserPrefToken(),
    ): Promise<ExistingEurekaNote | undefined> {
        if (!this.isReady) return;

        try {
            if (!token) throw new Error("Empty token");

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
