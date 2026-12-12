class Util {
    static sortByKey<T extends any[]>(array: T, key: string, reverse = false) {
        return array.sort(function (a, b) {
            const x = a[key];
            const y = b[key];

            const comparison = x < y ? -1 : x > y ? 1 : 0;
            return reverse ? -comparison : comparison;
        }) as T;
    }

    static GetParentDirectory(path: string) {
        if (!path) return "/";
        if (!path.includes("/")) {
            return "";
        }

        const pathParts = path.split("/");
        if (pathParts.length === 1) return "";
        pathParts.pop();

        return pathParts.join("/");
    }

    static GetFolderName(path: string) {
        if (!path.includes("/")) {
            return "";
        }

        const pathParts = path.split("/");

        return pathParts[pathParts.length - 1];
    }

    static GetFileName(path: string) {
        if (!path.includes("/")) {
            return path;
        }

        const pathParts = path.split("/");

        return pathParts[pathParts.length - 1];
    }

    static GetFileExtension(path: string) {
        const pathParts = path.split(".");

        if (pathParts.length <= 1) return "";

        return pathParts[pathParts.length - 1];
    }

    static RemoveNoteExtension(path: string) {
        const pathParts = path.split(".");

        if (pathParts.length === 0) return "";
        if (pathParts.length === 1) return path;

        return pathParts[pathParts.length - 2];
    }
}

export { Util };
