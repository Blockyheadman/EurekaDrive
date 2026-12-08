class EurekaDrive extends FilesystemDrive implements IFilesystemDrive {
    override FIXED = true;
    override REMOVABLE = true;
    override READONLY = true;
    override IDENTIFIES_AS: string = "eureka";
    override FILESYSTEM_SHORT: string = "EFS";
    override FILESYSTEM_LONG: string = "EurekaDrive";
    public override label: string = "Eureka Notes";

    public override CAPABILITIES: Record<DriveCapabilities, boolean> = {
        readDir: true,
        makeDir: false,
        readFile: false,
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

    constructor(uuid: string, letter: string) {
        super(uuid, letter);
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
        return result;
    }
}

export { EurekaDrive };
