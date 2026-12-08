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
        if (pathParts.length === 1) return pathParts[0];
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

    static GetNoteName(path: string) {
        if (!path.includes("/")) {
            return path;
        }

        const pathParts = path.split("/");

        return pathParts[-1];
    }

    static RemoveNoteExtension(path: string) {
        const pathParts = path.split(".");

        return pathParts[0];
    }
}

export { Util };
