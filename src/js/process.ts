import { ServerConnector } from "./api.js";
import { EurekaDrive } from "./drive.js";
import { ErrorHandler } from "./error.js";
import { TrayIcon } from "./tray.js";

class EurekaDriveProcess extends ThirdPartyProcess {
    private readonly driveID: string = "eurekaDrive";
    private started: boolean = false;

    constructor(
        pid: number,
        parentPid: number,
        app: AppProcessData,
        operationId: string,
        workingDirectory: string,
        ...args: any[]
    ) {
        super(pid, parentPid, app, operationId, workingDirectory);
    }

    public getAppPreference(key?: string) {
        if (key) {
            return this.userPreferences().appPreferences[this.app.id][key];
        } else {
            return this.userPreferences().appPreferences[this.app.id];
        }
    }

    public updateAppPreference(key: string, value: any) {
        this.userPreferences.update((v) => {
            v.appPreferences[this.app.id][key] = value;

            return v; // <- DO NOT FORGET TO RETURN!!!!
        });
    }

    async onStarted(): Promise<any> {
        const appPref = this.getAppPreference();
        console.log("appPref:", appPref);
        if (!appPref) {
            this.userPreferences.update((v) => {
                v.appPreferences[this.app.id] = {};

                return v; // <- DO NOT FORGET TO RETURN!!!!
            });
        }

        ServerConnector.loadToken(this);

        try {
            if (
                !(await fs.mountDrive(
                    this.driveID,
                    EurekaDrive,
                    undefined,
                    undefined,
                    ServerConnector.loadToken(this),
                ))
            ) {
                await ErrorHandler.warn(
                    `EurekaDrive couldn't mount the drive.
                    The drive is likely already mounted.`,
                );
                await this.killSelf();
                return false;
            }
        } catch (e) {
            await ErrorHandler.error(
                `EurekaDrive couldn't mount the drive.
                Error: ${e}`,
            );
            await this.killSelf();
            return false;
        }

        const trayIcon = await fs.direct(
            util.join(workingDirectory, "../icon.png"),
        );

        daemon.getShell()?.trayHost?.createTrayIcon(
            this.pid,
            this.app.id.concat("Tray"),
            {
                icon: trayIcon ?? "DriveIcon",
                popup: {
                    width: 200,
                    height: 265,
                },
            },
            TrayIcon,
        );

        await this.loadCSS("css/style.css");

        this.started = true;
        return true;
    }

    async stop() {
        if (this.started) {
            daemon.getShell()?.trayHost?.disposeProcessTrayIcons(this.pid);

            try {
                return await fs.umountDrive(this.driveID, true);
            } catch {
                return false;
            }
        }
        return true;
    }
}

export default EurekaDriveProcess;
