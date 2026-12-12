import type { ServerConnector } from "./api.js";
import { ErrorHandler } from "./error.js";
import type EurekaDriveProcess from "./process.js";

const TrayHTML = await loadHtml("../tray.html");
const LoginHTML = await loadHtml("../login.html");
const SettingsHTML = await loadHtml("../settings.html");

const LoadHTMLFailed =
    "<p>Uh oh.. The content failed to load. Contact the Developer (Blockyheadman) :p</p>";

const aboutText = `
This is a Eureka Notes drive for Sacruda!
I thought it was about time this gets written since
there's been some talk before about this kind of
project being written, but it never got written..
Until now!!`;

const creditsText = `
The base project this is written for is by none other than
Izaak Kuipers himself! Source code is out there for everyone to see!`;

const createAccountText = `
EurekaDrive requires an account before continuing.
If you've never made account there, you can go ahead and do so now.
Simply just hit the 'Register' button, create an account, and head back to
the tray here to login.`;

class TrayIcon extends TrayIconProcess {
    override name = "EurekaDriveTray";
    private serverConnector: ServerConnector;

    constructor(pid: number, parentPid: number, data: ShellTrayIcon) {
        super(pid, parentPid, data);

        const parentProc = handler.getProcess<EurekaDriveProcess>(parentPid);
        if (!parentProc) throw new Error("Parent process not found.");
        this.serverConnector = parentProc.serverConnector;
    }

    async renderPopup(popup: HTMLDivElement, target: EurekaDriveProcess) {
        popup.innerHTML = TrayHTML ?? LoadHTMLFailed;
        if (!(await this.setupBaseInteractions(popup, target))) {
            ErrorHandler.error(
                "Failed to load dashboard page. Killing app.",
                false,
                target.pid,
            );
            await target.killSelf();
        }
    }

    private async hideLogin(popup: HTMLDivElement) {
        const centerContainer =
            popup.querySelector<HTMLDivElement>("div.center-content");
        if (!centerContainer) return false;

        const loggedInText =
            centerContainer.querySelector<HTMLParagraphElement>(
                "p#trayLoggedInTxt",
            );
        if (!loggedInText) return false;

        const createAccountButton =
            centerContainer.querySelector<HTMLButtonElement>(
                "button#trayCreateAccount",
            );
        if (!createAccountButton) return false;

        const loginButton =
            centerContainer.querySelector<HTMLButtonElement>(
                "button#trayLogin",
            );
        if (!loginButton) return false;

        const settingsButton = centerContainer.querySelector<HTMLButtonElement>(
            "button#traySettings",
        );
        if (!settingsButton) return false;

        const logoutButton =
            centerContainer.querySelector<HTMLButtonElement>(
                "button#trayLogout",
            );
        if (!logoutButton) return false;

        const loadingSpinner =
            centerContainer.querySelector<HTMLDivElement>("div#traySpinner");
        if (!loadingSpinner) return false;

        // hide elements until further notice
        loadingSpinner.classList.remove("hidden");
        createAccountButton.classList.add("hidden");
        loginButton.classList.add("hidden");

        const userInfo = await this.serverConnector.getUserInfo();

        if (userInfo) {
            loggedInText.innerText = `Logged in as\n"${userInfo.username}"`;
            loggedInText.classList.remove("hidden");
            settingsButton.classList.remove("hidden");
            logoutButton.classList.remove("hidden");
            loadingSpinner.classList.add("hidden");
        } else {
            const parentProc = handler.getProcess<EurekaDriveProcess>(
                this.targetPid,
            );
            ErrorHandler.warn(
                `Your Eureka token expired.
                Please log in again to access your notes.`,
                false,
                parentProc?.pid,
            );
            if (parentProc) {
                parentProc.updateAppPreference("token", undefined);
            }

            return this.showLogin(popup);
        }

        return true;
    }

    private async showLogin(popup: HTMLDivElement) {
        const centerContainer =
            popup.querySelector<HTMLDivElement>("div.center-content");
        if (!centerContainer) return false;

        const loggedInText =
            centerContainer.querySelector<HTMLParagraphElement>(
                "p#trayLoggedInTxt",
            );
        if (!loggedInText) return false;

        const createAccountButton =
            centerContainer.querySelector<HTMLButtonElement>(
                "button#trayCreateAccount",
            );
        if (!createAccountButton) return false;

        const loginButton =
            centerContainer.querySelector<HTMLButtonElement>(
                "button#trayLogin",
            );
        if (!loginButton) return false;

        const settingsButton = centerContainer.querySelector<HTMLButtonElement>(
            "button#traySettings",
        );
        if (!settingsButton) return false;

        const logoutButton =
            centerContainer.querySelector<HTMLButtonElement>(
                "button#trayLogout",
            );
        if (!logoutButton) return false;

        const loadingSpinner =
            centerContainer.querySelector<HTMLDivElement>("div#traySpinner");
        if (!loadingSpinner) return false;

        createAccountButton.classList.remove("hidden");
        loginButton.classList.remove("hidden");
        loggedInText.classList.add("hidden");
        settingsButton.classList.add("hidden");
        logoutButton.classList.add("hidden");
        loadingSpinner.classList.add("hidden");
        return true;
    }

    private async setupBaseInteractions(
        popup: HTMLDivElement,
        target: EurekaDriveProcess,
    ) {
        const centerContainer =
            popup.querySelector<HTMLDivElement>("div.center-content");
        if (!centerContainer) return false;

        const titleText =
            centerContainer.querySelector<HTMLHeadingElement>("h1#trayTitle");
        if (!titleText) return false;
        titleText.innerText = target.app.data.metadata.name + " Dashboard";

        const versionText =
            centerContainer.querySelector<HTMLParagraphElement>(
                "p#trayVersionTxt",
            );
        if (!versionText) return false;
        versionText.innerText = "v" + target.app.data.metadata.version;

        const creatorText =
            centerContainer.querySelector<HTMLParagraphElement>(
                "p#trayCreatorTxt",
            );
        if (!creatorText) return false;
        creatorText.innerText = "by " + target.app.data.metadata.author;

        const loggedInText =
            centerContainer.querySelector<HTMLParagraphElement>(
                "p#trayLoggedInTxt",
            );
        if (!loggedInText) return false;

        const aboutButton =
            centerContainer.querySelector<HTMLButtonElement>(
                "button#trayAbout",
            );
        if (aboutButton) {
            aboutButton.addEventListener("click", async () => {
                await MessageBox(
                    {
                        title: "About",
                        message: aboutText,
                        buttons: [
                            {
                                caption: "Nice!",
                                action: () => {},
                                suggested: true,
                            },
                        ],
                        image: "InfoIcon",
                        sound: "arcos.dialog.info",
                    },
                    target.pid,
                    true,
                );
            });
        }

        const credsButton =
            centerContainer.querySelector<HTMLButtonElement>(
                "button#trayCreds",
            );
        if (credsButton) {
            credsButton.addEventListener("click", async () => {
                await MessageBox(
                    {
                        title: "Credits",
                        message: creditsText,
                        buttons: [
                            {
                                caption: "Take me there!",
                                action: () => {
                                    window.open(
                                        "https://github.com/izkuipers/Eureka-Notes",
                                        "_blank",
                                    );
                                },
                            },
                            {
                                caption: "Show me the app!",
                                action: () => {
                                    window.open(
                                        "https://eureka.izkuipers.nl/",
                                        "_blank",
                                    );
                                },
                            },
                            {
                                caption: "Okay!",
                                action: () => {},
                                suggested: true,
                            },
                        ],
                        image: "InfoIcon",
                        sound: "arcos.dialog.info",
                    },
                    target.pid,
                    true,
                );
            });
        }

        const createAccountButton =
            centerContainer.querySelector<HTMLButtonElement>(
                "button#trayCreateAccount",
            );
        if (createAccountButton) {
            createAccountButton.addEventListener("click", async () => {
                await MessageBox(
                    {
                        title: "Before you go..",
                        message: createAccountText,
                        buttons: [
                            {
                                caption: "Take me there!",
                                suggested: true,
                                action: () => {
                                    window.open(
                                        "https://eureka.izkuipers.nl/",
                                        "_blank",
                                    );
                                },
                            },
                            {
                                caption: "Take me back",
                                action: () => {},
                            },
                        ],
                        image: "InfoIcon",
                        sound: "arcos.dialog.info",
                    },
                    target.pid,
                    true,
                );
            });
        }

        const loginButton =
            centerContainer.querySelector<HTMLButtonElement>(
                "button#trayLogin",
            );
        if (loginButton) {
            loginButton.addEventListener("click", async () => {
                popup.innerHTML = LoginHTML ?? LoadHTMLFailed;
                if (!(await this.setupLoginInteractions(popup, target))) {
                    popup.innerHTML = TrayHTML ?? LoadHTMLFailed;
                    if (!(await this.setupBaseInteractions(popup, target))) {
                        ErrorHandler.error(
                            "Failed to re-load dashboard page. Killing app.",
                            false,
                            target.pid,
                        );
                        await target.killSelf();
                    }
                }
            });
        }

        const settingsButton = centerContainer.querySelector<HTMLButtonElement>(
            "button#traySettings",
        );
        if (settingsButton) {
            settingsButton.addEventListener("click", async () => {
                popup.innerHTML = SettingsHTML ?? LoadHTMLFailed;
                if (!(await this.setupSettingsInteractions(popup, target))) {
                    popup.innerHTML = TrayHTML ?? LoadHTMLFailed;
                    if (!(await this.setupBaseInteractions(popup, target))) {
                        ErrorHandler.error(
                            "Failed to re-load dashboard page. Killing app.",
                            false,
                            target.pid,
                        );
                        await target.killSelf();
                    }
                }
            });
        }

        const logoutButton =
            centerContainer.querySelector<HTMLButtonElement>(
                "button#trayLogout",
            );
        if (logoutButton) {
            logoutButton.addEventListener("click", async () => {
                if (await this.serverConnector.logout()) {
                    await this.showLogin(popup);
                }
            });
        }

        const quitButton =
            centerContainer.querySelector<HTMLButtonElement>("button#trayQuit");
        if (quitButton) {
            quitButton.addEventListener("click", () => {
                target.killSelf();
            });
        }

        if (this.serverConnector.getUserPrefToken() !== undefined) {
            return await this.hideLogin(popup);
        }

        return true;
    }

    private async setupLoginInteractions(
        popup: HTMLDivElement,
        target: EurekaDriveProcess,
    ) {
        const centerContainer =
            popup.querySelector<HTMLDivElement>("div.center-content");
        if (!centerContainer) return false;

        const usernameInput = centerContainer.querySelector<HTMLInputElement>(
            "input#trayUsernameField",
        );
        if (!usernameInput) return false;

        const username = target.getAppPreference("username");
        if (username && typeof username === "string") {
            usernameInput.value = username;
        }

        const passwordInput = centerContainer.querySelector<HTMLInputElement>(
            "input#trayPasswordField",
        );
        if (!passwordInput) return false;
        const errorText =
            centerContainer.querySelector<HTMLButtonElement>("p#trayLoginErr");
        if (!errorText) return false;

        const loginButton = centerContainer.querySelector<HTMLButtonElement>(
            "button#trayTryLogin",
        );
        if (!loginButton) return false;
        loginButton.addEventListener("click", async () => {
            const result = await this.serverConnector.login(
                usernameInput.value,
                passwordInput.value,
            );
            passwordInput.value = "";

            if (typeof result !== "string") {
                errorText.innerText = `${result.text}`;

                errorText.classList.remove("success-text");
                errorText.classList.add("error-text");
                errorText.classList.remove("hidden");
                return;
            } else {
                errorText.innerText = `Login Successful!`;

                errorText.classList.remove("error-text");
                errorText.classList.add("success-text");
                errorText.classList.remove("hidden");

                const image = await fs.direct(
                    util.join(workingDirectory, "..", "icon.png"),
                );
                const elevated = await daemon.elevation?.manuallyElevate({
                    what: "EurekaDrive needs your permission to save a token to AppPreferences",
                    image: image ?? "DriveIcon",
                    title: target.name,
                    description: "by Blockyheadman",
                    level: 1,
                });

                if (elevated) {
                    target.updateAppPreference("username", usernameInput.value);
                    target.updateAppPreference("token", result);
                }

                popup.innerHTML = TrayHTML ?? LoadHTMLFailed;
                if (!(await this.setupBaseInteractions(popup, target))) {
                    popup.innerHTML = LoginHTML ?? LoadHTMLFailed;
                    if (!(await this.setupLoginInteractions(popup, target))) {
                        ErrorHandler.error(
                            "Failed to re-load login page. Killing app.",
                            false,
                            target.pid,
                        );
                        await target.killSelf();
                    }
                }
            }
        });

        const cancelButton = centerContainer.querySelector<HTMLButtonElement>(
            "button#trayLoginCancel",
        );
        if (!cancelButton) return false;
        cancelButton.addEventListener("click", async () => {
            popup.innerHTML = TrayHTML ?? LoadHTMLFailed;
            if (!(await this.setupBaseInteractions(popup, target))) {
                popup.innerHTML = LoginHTML ?? LoadHTMLFailed;
                if (!(await this.setupLoginInteractions(popup, target))) {
                    ErrorHandler.error(
                        "Failed to re-load login page. Killing app.",
                        false,
                        target.pid,
                    );
                    await target.killSelf();
                }
            }
        });

        return true;
    }

    private async setupSettingsInteractions(
        popup: HTMLDivElement,
        target: EurekaDriveProcess,
    ) {
        const centerContainer =
            popup.querySelector<HTMLDivElement>("div.center-content");
        if (!centerContainer) return false;

        const settingsTitleText = popup.querySelector<HTMLHeadingElement>(
            "h1#traySettingsTitle",
        );
        if (!settingsTitleText) return false;
        settingsTitleText.innerText =
            target.app.data.metadata.name + " Settings";

        const backButton = centerContainer.querySelector<HTMLButtonElement>(
            "button#traySettingsBack",
        );
        if (!backButton) return false;

        const showConcealedCheckbox =
            centerContainer.querySelector<HTMLInputElement>(
                "input#trayShowConcealed",
            );
        if (!showConcealedCheckbox) return false;

        const readonlyModeCheckbox =
            centerContainer.querySelector<HTMLInputElement>(
                "input#trayReadonlyMode",
            );
        if (!readonlyModeCheckbox) return false;

        const suppressOverwriteCheckbox =
            centerContainer.querySelector<HTMLInputElement>(
                "input#trayHideOverwMsg",
            );
        if (!suppressOverwriteCheckbox) return false;

        // setup the inputs

        backButton.addEventListener("click", async () => {
            popup.innerHTML = TrayHTML ?? LoadHTMLFailed;
            if (!(await this.setupBaseInteractions(popup, target))) {
                popup.innerHTML = SettingsHTML ?? LoadHTMLFailed;
                if (!(await this.setupSettingsInteractions(popup, target))) {
                    ErrorHandler.error(
                        "Failed to re-load settings page. Killing app.",
                        false,
                        target.pid,
                    );
                    await target.killSelf();
                }
            }
        });

        const showConcealed: boolean | undefined =
            target.getAppPreference("showConcealed");
        showConcealedCheckbox.checked = showConcealed ?? false;

        showConcealedCheckbox.addEventListener("change", () => {
            target.updateAppPreference(
                "showConcealed",
                showConcealedCheckbox.checked,
            );
        });

        const readonlyMode: boolean | undefined =
            target.getAppPreference("readonlyMode");
        readonlyModeCheckbox.checked = readonlyMode ?? true;

        readonlyModeCheckbox.addEventListener("change", async () => {
            target.updateAppPreference(
                "readonlyMode",
                readonlyModeCheckbox.checked,
            );
            suppressOverwriteCheckbox.disabled = readonlyModeCheckbox.checked;
            await target.showRequiresRestart();
        });

        suppressOverwriteCheckbox.disabled = readonlyMode ?? true;

        const suppressOverwrite: boolean | undefined =
            target.getAppPreference("suppressOverwrite");
        suppressOverwriteCheckbox.checked = suppressOverwrite ?? false;

        suppressOverwriteCheckbox.addEventListener("change", async () => {
            target.updateAppPreference(
                "suppressOverwrite",
                suppressOverwriteCheckbox.checked,
            );
        });

        return true;
    }
}

export { TrayIcon };
