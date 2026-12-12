import { ServerConnector } from "./api.js";
import { EurekaDrive } from "./drive.js";
import { ErrorHandler } from "./error.js";
import { TrayIcon } from "./tray.js";

const welcomeText = `
It seems this is your first time launching EurekaDrive.
This TPA mounts and lets you access your Eureka notes within Sacruda!
Everything you'll need to do to setup or manage the drive is located
inside the tray icon.`;

class EurekaDriveProcess extends ThirdPartyProcess {
    private readonly driveID: string = "eurekaDrive";
    readonly serverConnector: ServerConnector = new ServerConnector(this);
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
    public async showRequiresRestart() {
        await MessageBox(
            {
                title: "Changes require a relaunch",
                message: `EurekaDrive requires a relaunch in order to
        apply the changes you've made.`,
                buttons: [
                    { caption: "Do it later", action: () => {} },
                    {
                        caption: "Relaunch now",
                        suggested: true,
                        action: async () => {
                            await this.killSelf();
                            try {
                                const result = await daemon.spawn?.spawnApp(
                                    this.app.id,
                                    daemon.pid,
                                );
                            } catch (err) {
                                console.error("couldn't respawn TPA:", err);
                            }
                        },
                    },
                ],
                image: "WarningIcon",
                sound: "arcos.dialog.warning",
            },
            this.pid,
        );
    }

    async onStarted(): Promise<any> {
        const appPref = this.getAppPreference();
        if (!appPref) {
            this.userPreferences.update((v) => {
                v.appPreferences[this.app.id] = {};

                return v; // <- DO NOT FORGET TO RETURN!!!!
            });
        }

        if (!(await this.serverConnector.setup())) return false;

        const trayIcon = await fs.direct(
            util.join(workingDirectory, "../icon.png"),
        );
        const trayIconCreated = await daemon
            .getShell()
            ?.trayHost?.createTrayIcon(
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
        if (!trayIconCreated) {
            await ErrorHandler.error(
                `EurekaDrive couldn't create the tray icon.
                If this issue persists, update or contact the developer.`,
                false,
                this.pid,
            );
            await this.killSelf();
            return false;
        }

        try {
            if (
                !(await fs.mountDrive(
                    this.driveID,
                    EurekaDrive,
                    undefined,
                    undefined,
                    this.serverConnector,
                    this,
                ))
            ) {
                await ErrorHandler.warn(
                    `EurekaDrive couldn't mount the drive.
                    The drive is likely already mounted.`,
                    false,
                    this.pid,
                );
                await this.killSelf();
                return false;
            }
        } catch (e) {
            await ErrorHandler.error(
                `EurekaDrive couldn't mount the drive.
                Error: ${e}`,
                false,
                this.pid,
            );
            await this.killSelf();
            return false;
        }

        await this.loadCSS("css/style.css");

        this.started = true;

        if (this.getAppPreference("ranBefore") === undefined) {
            await MessageBox(
                {
                    title: "Welcome to EurekaDrive!",
                    message: welcomeText,
                    buttons: [
                        {
                            caption: "Nevermind..",
                            action: () => {
                                this.killSelf();
                            },
                        },
                        {
                            caption: "Ok!",
                            suggested: true,
                            action: () => {
                                this.updateAppPreference(
                                    "showConcealed",
                                    false,
                                );
                                this.updateAppPreference("readonlyMode", true);
                                this.updateAppPreference(
                                    "suppressOverwrite",
                                    false,
                                );
                                this.updateAppPreference("ranBefore", true);
                            },
                        },
                    ],
                },
                this.pid,
                true,
            );
        }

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
