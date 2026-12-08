import { ServerConnector } from "./api.js";
import { Util } from "./util.js";

class EurekaDrive extends FilesystemDrive implements IFilesystemDrive {
    override FIXED = true;
    override REMOVABLE = true;
    override READONLY = true;
    override IDENTIFIES_AS: string = "eureka";
    override FILESYSTEM_SHORT: string = "EFS";
    override FILESYSTEM_LONG: string = "EurekaDrive";
    public override label: string = "Eureka Notes";

    private token?: string;

    public override CAPABILITIES: Record<DriveCapabilities, boolean> = {
        readDir: true,
        makeDir: false,
        readFile: true,
        writeFile: false,
        copyItem: false,
        moveItem: false,
        deleteItem: false,
        tree: false,
        direct: false,
        bulk: false,
        stat: false,
        quota: false,
    };

    constructor(uuid: string, letter: string, ...args: any[]) {
        super(uuid, letter);

        console.log(args);
        this.token = args[0];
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

        const apiResult = await ServerConnector.readFolderByPath(
            path,
            this.token,
        );

        if (!apiResult) {
            return undefined;
        }

        const dirs: FolderEntry[] = apiResult.folders.map((val) => {
            console.log("folderEntry:", val);
            const dir: FolderEntry = {
                name: val.name,
                dateCreated: new Date(),
                dateModified: new Date(),
                itemId: "eurekaFolder",
            };
            return dir;
        });

        const files: FileEntry[] = apiResult.notes.map((val) => {
            console.log("fileEntry:", val);
            const file: FileEntry = {
                name: val.name + ".txt",
                dateCreated: new Date(val.createdAt),
                dateModified: new Date(val.updatedAt),
                itemId: val._id,
                size: val.size,
                mimeType: "text/plain",
            };
            return file;
        });

        result.dirs = dirs;
        result.files = files;

        return result;
    }

    async readFile(
        path: string,
        onProgress?: FilesystemProgressCallback,
    ): Promise<ArrayBuffer | undefined> {
        console.log("readFile:", path);
        console.log("readFile:", Util.GetParentDirectory(path));

        const folderSearch = await ServerConnector.readFolderByPath(
            Util.GetParentDirectory(path),
            this.token,
        );
        if (!folderSearch) return;
        console.log("apiResult:", folderSearch);

        const note = folderSearch.notes.find((val) => {
            const name = val.name;
            const noteName = Util.RemoveNoteExtension(Util.GetNoteName(path));
            const result = name === noteName;
            return result;
        });
        if (!note) return;
        console.log("note:", note);

        const apiResult = await ServerConnector.readNote(note._id, this.token);
        if (!apiResult) return;

        console.log(apiResult);

        let arrayBuf = new Uint8Array(apiResult.data.length);
        for (let i = 0; i < apiResult.data.length; i++) {
            if (onProgress)
                onProgress({
                    type: "size",
                    max: apiResult.data.length,
                    value: i,
                    what: apiResult.name,
                });
            arrayBuf[i] = apiResult.data.charCodeAt(i);
        }

        return arrayBuf.buffer;
    }
}

export { EurekaDrive };
