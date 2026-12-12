import type { ServerConnector } from "./api.js";

class ErrorHandler {
    static async warn(
        message: string,
        important: boolean = false,
        parentPid?: number,
    ) {
        await MessageBox(
            {
                title: "Uh oh!",
                message: message,
                buttons: [
                    {
                        caption: "Ok",
                        suggested: true,
                        action: () => {},
                    },
                ],
                image: "WarningIcon",
                sound: "arcos.dialog.warning",
            },
            parentPid ?? daemon.pid,
            important,
        );
    }

    static async error(
        message: string,
        important: boolean = false,
        parentPid?: number,
    ) {
        await MessageBox(
            {
                title: "Uh oh!",
                message: message,
                buttons: [
                    {
                        caption: "Ok",
                        suggested: true,
                        action: () => {},
                    },
                ],
                image: "ErrorIcon",
                sound: "arcos.dialog.error",
            },
            parentPid ?? daemon.pid,
            important,
        );
    }

    static async globalErrorHandler(
        err: any,
        serverConnector: ServerConnector,
    ) {
        const axiosError = axios.isAxiosError(err) && (err as AxiosError);

        if (axiosError) {
            const data = axiosError.response?.data as
                | { error?: string }
                | undefined;

            if (
                data?.error?.startsWith("AuthorizationError") &&
                data?.error?.includes("Invalid token") &&
                serverConnector.loggedIn()
            ) {
                setTimeout(async () => {
                    await serverConnector.logout();

                    await MessageBox(
                        {
                            title: "Login expired",
                            message:
                                "Your token has expired because you didn't use eureka for too long. Please log in again.",
                            buttons: [
                                {
                                    caption: "Ok",
                                    suggested: true,
                                    action: () => {},
                                },
                            ],
                        },
                        daemon.pid,
                    );
                }, 100);
            }
            switch (axiosError.status) {
                case 401:
                case 400:
                case 404:
                case 409:
                    console.log(
                        `Not globally notifying non-critical status code '${axiosError.status}'.`,
                    );
                    break;
                case 500:
                default:
                    if (axiosError.code !== "ERR_NETWORK")
                        MessageBox(
                            {
                                title: "Eureka Error",
                                message: `The server encountered an error: ${axiosError.code} ${err}`,
                                buttons: [
                                    {
                                        caption: "Okay",
                                        action: () => {},
                                        suggested: true,
                                    },
                                ],
                            },
                            daemon.pid,
                        );
                    break;
            }
        } else {
            console.error(err);
            this.error(err);
        }
    }
}

export { ErrorHandler };
