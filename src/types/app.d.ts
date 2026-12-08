// Place types specific to your application in here.

export type AxiosErrorResponse = {
    code: number;
    text: string;
};

export interface EurekaUser {
    username: string;
    passwordHash: string;
    preferences: UserPreferences;
}

export interface ExistingEurekaUser extends EurekaUser {
    _id: string;
}

export interface EurekaFolder {
    userId: string;
    parentId?: string;
    name: string;
    conceiled: boolean;
}

export interface ExistingEurekaFolder extends EurekaFolder {
    _id: string;
    createdAt: string;
    modifiedAt: string;
}

export interface FolderRead {
    folders: ExistingEurekaFolder[];
    notes: PartialEurekaNote[];
    totalSize: number;
    folderId: string;
    folderName: string;
    parentFolderId?: string;
}

export interface EurekaNote {
    folderId?: string;
    userId: string;
    name: string;
    data: string;
    pinned: boolean;
    conceiled: boolean;
}

export interface ExistingEurekaNote extends EurekaNote {
    _id: string;
    updatedAt: string;
    createdAt: string;
}

export type PartialEurekaNote = Omit<
    Omit<Omit<ExistingEurekaNote, "data">, "folderId">,
    "userId"
> & { size: number };
export type PartialEurekaNoteWithData = PartialEurekaNote & { data: string };
export type NoteSearchResults = { itemRef: number; item: PartialEurekaNote }[];
