import type { ExistingEurekaFolder, PartialEurekaNote } from "../types/app.js";
import type { ServerConnector } from "./api.js";
import { ErrorHandler } from "./error.js";
import EurekaDriveProcess from "./process.js";
import { Util } from "./util.js";

const notLoggedInFileData = `
In order to access your notes in Eureka, you need to log in first.
Don't fret, it's real easy.

If you've never made an account before, go ahead to the 'Create Account'
button and it will take you to the website to do so. A popup will inform
you more in case you need it.

Click the tray icon and hit the 'Login' button if you haven't already.
This will show an in-place login page. Type in your Eureka username and
password into the boxes and login.

Your username and password are NEVER stored during this process.

Once you're logged in, refresh the drive contents and you'll have access
to your bright ideas in no time!
`;

class EurekaDrive extends FilesystemDrive implements IFilesystemDrive {
    override FIXED = true;
    override REMOVABLE = true;
    override READONLY = true;
    override IDENTIFIES_AS: string = "generic";
    override FILESYSTEM_SHORT: string = "EFS";
    override FILESYSTEM_LONG: string = "EurekaDrive";
    public override label: string = "Eureka Notes";

    private serverConnector: ServerConnector;
    private app: EurekaDriveProcess;

    public override CAPABILITIES: Record<DriveCapabilities, boolean> = {
        readDir: true,
        makeDir: true,
        readFile: true,
        writeFile: true,
        copyItem: false,
        moveItem: false,
        deleteItem: true,
        tree: false,
        direct: false,
        bulk: false,
        stat: false,
        quota: false,
    };

    constructor(
        uuid: string,
        letter: string,
        serverConnector: ServerConnector,
        proc: EurekaDriveProcess,
    ) {
        super(uuid, letter);

        this.serverConnector = serverConnector;
        this.app = proc;

        const readonlyMode: boolean | undefined =
            this.app.getAppPreference("readonlyMode");
        this.READONLY = readonlyMode ?? true;
    }

    // #region Helpers

    private createDriveNotLoggedInFileData() {
        let arrayBuf = new Uint8Array(notLoggedInFileData.length);
        for (let i = 0; i < notLoggedInFileData.length; i++) {
            arrayBuf[i] = notLoggedInFileData.charCodeAt(i);
        }

        return arrayBuf;
    }

    private createDriveNotLoggedInData() {
        const infoFileData = this.createDriveNotLoggedInFileData();

        const infoFile: FileEntry = {
            name: "Log in to Eureka.txt",
            itemId: "login-to-eureka",
            dateCreated: new Date(),
            dateModified: new Date(),
            mimeType: "text/plain",
            size: infoFileData.length,
        };

        const data: DirectoryReadReturn = {
            dirs: [],
            files: [infoFile],
            totalFolders: 0,
            totalSize: infoFileData.length,
            shortcuts: {},
            totalFiles: 1,
        };

        return data;
    }

    private async deleteFolder(folder: ExistingEurekaFolder): Promise<boolean> {
        return await this.serverConnector.deleteFolder(folder._id);
    }

    private async deleteNote(note: PartialEurekaNote) {
        return await this.serverConnector.deleteNote(note._id);
    }

    // #endregion Helpers

    // #region FilesystemDrive functions

    async createDirectory(path: string): Promise<boolean> {
        if (path.trim().length === 0) return false;
        if (!path.startsWith("/")) path = "/" + path;

        return await this.serverConnector.createFolder(path);
    }

    async readDir(path: string): Promise<DirectoryReadReturn | undefined> {
        const result: DirectoryReadReturn = {
            dirs: [],
            files: [],
            shortcuts: {},
            totalFiles: 0,
            totalFolders: 0,
            totalSize: 0,
        };

        const apiResult = await this.serverConnector.readFolderByPath(path);
        if (!apiResult) return this.createDriveNotLoggedInData();

        const showConcealed: boolean | undefined =
            this.app.getAppPreference("showConcealed");

        const dirs: FolderEntry[] = apiResult.folders
            .map((val) => {
                const dir: FolderEntry = {
                    name: val.name,
                    dateCreated: new Date(),
                    dateModified: new Date(),
                    itemId: "eurekaFolder",
                };

                if (val.conceiled && !showConcealed) return;

                return dir;
            })
            .filter((val) => {
                return val !== undefined;
            });

        const files: FileEntry[] = apiResult.notes
            .map((val) => {
                result.totalSize += val.size;
                const file: FileEntry = {
                    name: val.name + ".txt",
                    dateCreated: new Date(val.createdAt),
                    dateModified: new Date(val.updatedAt),
                    itemId: val._id,
                    size: val.size,
                    mimeType: "text/plain",
                };
                if (val.conceiled && !showConcealed) return;

                return file;
            })
            .filter((val) => {
                return val !== undefined;
            });

        result.dirs = dirs;
        result.files = files;
        result.totalFolders = dirs.length;
        result.totalFiles = files.length;

        return result;
    }

    async writeFile(
        path: string,
        data: Blob,
        onProgress?: FilesystemProgressCallback,
    ): Promise<boolean> {
        const directory = Util.GetParentDirectory(path);
        const fileName = Util.GetNoteName(path);
        const fileNameNoExt = Util.RemoveNoteExtension(fileName);
        const extension = Util.GetFileExtension(fileName);

        let filesystemProg: FilesystemProgress = {
            type: "percentage",
            max: 1,
            value: 0,
            what: "Writing a note..",
        };

        if (fileName.endsWith(".")) {
            ErrorHandler.error(
                `Incorrect file name "${fileName}". Extension must be '.txt' or empty.`,
            );
            return false;
        }

        if (
            extension.toLowerCase() !== "txt" &&
            extension.toLowerCase() !== "md" &&
            extension.length !== 0
        ) {
            ErrorHandler.error(
                `Incorrect file name "${fileName}". Extension must be '.txt' or empty.`,
            );
            return false;
        }

        const folderSearch =
            await this.serverConnector.readFolderByPath(directory);
        if (!folderSearch) return false;

        const note = folderSearch.notes.find((val) => {
            const name = val.name;
            const result = name === fileNameNoExt;
            return result;
        });

        onProgress?.(filesystemProg);

        if (note) {
            await MessageBox(
                {
                    title: "Note Name Conflict",
                    message: `The note name "${fileNameNoExt}" is conflicting with an existing note.
Do you wish to overwrite the existing note?`,
                    buttons: [
                        { caption: "No", action: () => {} },
                        {
                            caption: "Yes",
                            action: async () => {
                                const text = await data.text();

                                const apiResult =
                                    await this.serverConnector.writeNote(
                                        note._id,
                                        text,
                                    );

                                if (!apiResult) return;

                                filesystemProg.value = 1;
                                onProgress?.(filesystemProg);
                            },
                        },
                    ],
                    image: "WarningIcon",
                    sound: "arcos.dialog.warning",
                },
                daemon.getShell()?.pid ?? daemon.pid,
                true,
            );
        } else {
            const text = await data.text();

            let folderId: string | undefined = undefined;
            if (directory.length > 0) {
                folderId = folderSearch.folderId;
            }

            const note = await this.serverConnector.createNote(
                fileNameNoExt,
                text,
                folderId,
            );
            if (!note) return false;

            filesystemProg.value = 1;
            onProgress?.(filesystemProg);
        }

        return true;
    }

    async readFile(
        path: string,
        onProgress?: FilesystemProgressCallback,
    ): Promise<ArrayBuffer | undefined> {
        const folderSearch = await this.serverConnector.readFolderByPath(
            Util.GetParentDirectory(path),
        );
        if (!folderSearch) return this.createDriveNotLoggedInFileData().buffer;

        const note = folderSearch.notes.find((val) => {
            const name = val.name;
            const noteName = Util.RemoveNoteExtension(Util.GetNoteName(path));
            const result = name === noteName;
            return result;
        });
        if (!note) return;

        const apiResult = await this.serverConnector.readNote(note._id);
        if (!apiResult) return this.createDriveNotLoggedInFileData().buffer;

        let arrayBuf = new Uint8Array(apiResult.data.length);
        for (let i = 0; i < apiResult.data.length; i++) {
            onProgress?.({
                type: "size",
                max: apiResult.data.length,
                value: i,
                what: apiResult.name,
            });
            arrayBuf[i] = apiResult.data.charCodeAt(i);
        }

        return arrayBuf.buffer;
    }

    async deleteItem(path: string): Promise<boolean> {
        const directory = Util.GetParentDirectory(path);
        const fileName = Util.GetNoteName(path);
        const fileNameNoExt = Util.RemoveNoteExtension(fileName);
        const extension = Util.GetFileExtension(fileName);

        const folderSearch =
            await this.serverConnector.readFolderByPath(directory);
        if (!folderSearch) return false;

        const folder = folderSearch.folders.find((val) => {
            const name = val.name;
            const result = name === fileName;
            return result;
        });
        const note = folderSearch.notes.find((val) => {
            const name = val.name;
            const result = name === fileNameNoExt;
            return result;
        });

        // conflict
        if (folder && note) {
            await MessageBox(
                {
                    title: "Delete conflict",
                    message: `Would you like to delete the folder
                    "${folder.name}" or the note "${note.name}"`,
                    buttons: [
                        {
                            caption: "Cancel",
                            action: () => {},
                        },
                        {
                            caption: "Delete folder",
                            action: async () => {
                                await this.deleteFolder(folder);
                            },
                        },
                        {
                            caption: "Delete note",
                            action: async () => {
                                await this.deleteNote(note);
                            },
                        },
                    ],
                    image: "WarningIcon",
                    sound: "arcos.dialog.warning",
                },
                daemon.getShell()?.pid ?? daemon.pid,
                true,
            );
        } else {
            if (folder) {
                return await this.deleteFolder(folder);
            } else if (note) {
                return await this.deleteNote(note);
            } else {
                //neither?? if there's a will, there's a way
                ErrorHandler.error(
                    "Somehow, some way, you managed to get this error. Nice job.",
                );
            }
        }

        return true;
    }

    async stat(path: string): Promise<FilesystemStat | undefined> {
        return;
    }

    // #endregion FilesystemDrive functions
}

export { EurekaDrive };
