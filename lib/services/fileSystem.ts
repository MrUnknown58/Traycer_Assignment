// lib/services/fileSystem.ts

/**
 * File System Service
 * Handles reading and writing files in the project using File System Access API
 */

export interface FileNode {
  name: string;
  path: string;
  type: "file" | "directory";
  children?: FileNode[];
  size?: number;
  modified?: Date;
}

export interface FileContent {
  path: string;
  content: string;
  language: string;
  size: number;
  modified?: Date;
}

export interface WriteFileOptions {
  createDirectories?: boolean;
  backup?: boolean;
}

class FileSystemService {
  private rootHandle: FileSystemDirectoryHandle | null = null;
  private hasAccessGranted: boolean = false;

  /**
   * Check if File System Access API is supported
   */
  isSupported(): boolean {
    if (typeof window === "undefined") {
      return false;
    }
    return "showDirectoryPicker" in window;
  }

  /**
   * Request access to a directory
   */
  async requestDirectoryAccess(): Promise<boolean> {
    if (!this.isSupported()) {
      console.warn("File System Access API not supported");
      return false;
    }

    try {
      this.rootHandle = await (window as any).showDirectoryPicker({
        mode: "readwrite",
        startIn: "documents",
      });
      this.hasAccessGranted = true;
      return true;
    } catch (error) {
      console.error("Directory access denied:", error);
      return false;
    }
  }

  /**
   * Get root directory handle (requests access if needed)
   */
  private async getRootHandle(): Promise<FileSystemDirectoryHandle | null> {
    if (!this.rootHandle && this.isSupported()) {
      await this.requestDirectoryAccess();
    }
    return this.rootHandle;
  }

  /**
   * Read the contents of a file
   */
  async readFile(filePath: string): Promise<FileContent> {
    const root = await this.getRootHandle();

    if (!root) {
      // Fallback to mock data if no access
      return {
        path: filePath,
        content: `// Mock content for ${filePath}\n// Click "Open Project Folder" to enable real file access`,
        language: this.getLanguageFromPath(filePath),
        size: 0,
        modified: new Date(),
      };
    }

    try {
      const fileHandle = await this.getFileHandle(root, filePath);
      if (!fileHandle) {
        throw new Error(`File not found: ${filePath}`);
      }

      const file = await fileHandle.getFile();
      const content = await file.text();

      return {
        path: filePath,
        content,
        language: this.getLanguageFromPath(filePath),
        size: file.size,
        modified: new Date(file.lastModified),
      };
    } catch (error) {
      console.error("Error reading file:", error);
      throw error;
    }
  }

  /**
   * Write content to a file
   */
  async writeFile(
    filePath: string,
    content: string,
    options: WriteFileOptions = {}
  ): Promise<void> {
    const root = await this.getRootHandle();

    if (!root) {
      throw new Error(
        "No directory access. Please select a project folder first."
      );
    }

    try {
      // Create backup if requested
      if (options.backup) {
        const exists = await this.fileExists(filePath);
        if (exists) {
          const backupPath = `${filePath}.backup`;
          const originalContent = await this.readFile(filePath);
          await this.writeFileInternal(
            root,
            backupPath,
            originalContent.content
          );
        }
      }

      // Write the file
      await this.writeFileInternal(root, filePath, content);
    } catch (error) {
      console.error("Error writing file:", error);
      throw error;
    }
  }

  /**
   * Internal method to write file content
   */
  private async writeFileInternal(
    root: FileSystemDirectoryHandle,
    filePath: string,
    content: string
  ): Promise<void> {
    const parts = filePath.split("/");
    const fileName = parts.pop()!;

    // Navigate to or create directory structure
    let currentDir = root;
    for (const part of parts) {
      try {
        currentDir = await currentDir.getDirectoryHandle(part, {
          create: true,
        });
      } catch (error) {
        console.error(`Error creating directory ${part}:`, error);
        throw error;
      }
    }

    // Get or create file
    const fileHandle = await currentDir.getFileHandle(fileName, {
      create: true,
    });

    // Write content
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
  }

  /**
   * Get file handle from path
   */
  private async getFileHandle(
    root: FileSystemDirectoryHandle,
    filePath: string
  ): Promise<FileSystemFileHandle | null> {
    const parts = filePath.split("/");
    const fileName = parts.pop()!;

    let currentDir = root;
    for (const part of parts) {
      try {
        currentDir = await currentDir.getDirectoryHandle(part);
      } catch {
        return null;
      }
    }

    try {
      return await currentDir.getFileHandle(fileName);
    } catch {
      return null;
    }
  }

  /**
   * Read directory structure
   */
  async readDirectory(dirPath: string): Promise<FileNode[]> {
    const root = await this.getRootHandle();

    if (!root) {
      return this.getMockDirectory();
    }

    try {
      const parts = dirPath.split("/").filter((p) => p && p !== ".");
      let currentDir = root;

      for (const part of parts) {
        currentDir = await currentDir.getDirectoryHandle(part);
      }

      const nodes: FileNode[] = [];
      for await (const entry of (currentDir as any).values()) {
        const fullPath =
          dirPath === "." ? entry.name : `${dirPath}/${entry.name}`;

        if (entry.kind === "directory") {
          nodes.push({
            name: entry.name,
            path: fullPath,
            type: "directory",
          });
        } else {
          const file = await entry.getFile();
          nodes.push({
            name: entry.name,
            path: fullPath,
            type: "file",
            size: file.size,
            modified: new Date(file.lastModified),
          });
        }
      }

      return nodes.sort((a, b) => {
        if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
        return a.name.localeCompare(b.name);
      });
    } catch (error) {
      console.error("Error reading directory:", error);
      return [];
    }
  }

  /**
   * Check if a file exists
   */
  async fileExists(filePath: string): Promise<boolean> {
    const root = await this.getRootHandle();

    if (!root) {
      return false;
    }

    try {
      const fileHandle = await this.getFileHandle(root, filePath);
      return fileHandle !== null;
    } catch {
      return false;
    }
  }

  /**
   * Create a directory
   */
  async createDirectory(dirPath: string): Promise<void> {
    // TODO: Implement actual directory creation
    console.log("Creating directory:", dirPath);
  }

  /**
   * Delete a file
   */
  async deleteFile(filePath: string): Promise<void> {
    // TODO: Implement actual file deletion
    console.log("Deleting file:", filePath);
  }

  /**
   * Get file tree for display
   */
  async getFileTree(rootPath: string = "."): Promise<FileNode> {
    const root = await this.getRootHandle();

    if (!root) {
      return this.getMockFileTree();
    }

    try {
      const buildTree = async (
        dirHandle: FileSystemDirectoryHandle,
        path: string
      ): Promise<FileNode> => {
        const children: FileNode[] = [];

        for await (const entry of (dirHandle as any).values()) {
          const fullPath = path === "." ? entry.name : `${path}/${entry.name}`;

          // Skip hidden files and node_modules
          if (entry.name.startsWith(".") || entry.name === "node_modules") {
            continue;
          }

          if (entry.kind === "directory") {
            const subTree = await buildTree(entry, fullPath);
            children.push(subTree);
          } else {
            const file = await entry.getFile();
            children.push({
              name: entry.name,
              path: fullPath,
              type: "file",
              size: file.size,
              modified: new Date(file.lastModified),
            });
          }
        }

        // Sort: directories first, then alphabetically
        children.sort((a, b) => {
          if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
          return a.name.localeCompare(b.name);
        });

        return {
          name: dirHandle.name,
          path,
          type: "directory",
          children,
        };
      };

      return await buildTree(root, rootPath);
    } catch (error) {
      console.error("Error building file tree:", error);
      return this.getMockFileTree();
    }
  }

  /**
   * Get mock file tree when no access is granted
   */
  private getMockFileTree(): FileNode {
    return {
      name: "project",
      path: ".",
      type: "directory",
      children: [
        {
          name: "📁 Click 'Open Project Folder' to access your files",
          path: "_placeholder",
          type: "file",
        },
      ],
    };
  }

  /**
   * Get mock directory listing
   */
  private getMockDirectory(): FileNode[] {
    return [
      {
        name: "Click 'Open Project Folder' to access your files",
        path: "_placeholder",
        type: "file",
      },
    ];
  }

  /**
   * Get language/syntax highlighting mode from file path
   */
  private getLanguageFromPath(filePath: string): string {
    const ext = filePath.split(".").pop()?.toLowerCase();
    const languageMap: Record<string, string> = {
      ts: "typescript",
      tsx: "tsx",
      js: "javascript",
      jsx: "jsx",
      json: "json",
      css: "css",
      scss: "scss",
      html: "html",
      md: "markdown",
      py: "python",
      go: "go",
      rs: "rust",
      java: "java",
      cpp: "cpp",
      c: "c",
    };

    return languageMap[ext || ""] || "plaintext";
  }

  /**
   * Search files by pattern
   */
  async searchFiles(
    pattern: string,
    rootPath: string = "."
  ): Promise<FileNode[]> {
    // TODO: Implement actual file search
    console.log("Searching files:", pattern, "in", rootPath);
    return [];
  }
}

// Export singleton instance
export const fileSystem = new FileSystemService();
