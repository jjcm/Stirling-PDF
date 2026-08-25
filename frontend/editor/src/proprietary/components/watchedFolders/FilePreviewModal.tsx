import { useEffect, useState, lazy, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { Modal, Center, Text, Box, Loader } from "@mantine/core";
import { FileId } from "@app/types/fileContext";
import { fileStorage } from "@app/services/fileStorage";
import { PdfViewerToolbar } from "@app/components/viewer/PdfViewerToolbar";
import { ViewerProvider } from "@app/contexts/ViewerContext";
import { Z_INDEX_OVER_FILE_MANAGER_MODAL } from "@app/styles/zIndex";

// Lazy: LocalEmbedPDF drags the whole PDF-viewer vendor bundle with it, and
// this modal is registered app-wide, so a static import would put that bundle
// on the eager boot path of every page.
const LocalEmbedPDF = lazy(() =>
  import("@app/components/viewer/LocalEmbedPDF").then((m) => ({
    default: m.LocalEmbedPDF,
  })),
);

interface FilePreviewModalProps {
  fileId?: FileId | null;
  /** Pass a File directly (e.g. outputs not stored in IDB). */
  file?: File | null;
  fileName: string;
  onClose: () => void;
}

export function FilePreviewModal({
  fileId,
  file: fileProp,
  fileName,
  onClose,
}: FilePreviewModalProps) {
  const { t } = useTranslation();
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (fileProp) {
      setFile(fileProp);
      setError(false);
      setLoading(false);
      return;
    }
    if (!fileId) {
      setFile(null);
      setError(false);
      setLoading(false);
      return;
    }
    setError(false);
    setLoading(true);
    fileStorage
      .getStirlingFile(fileId)
      .then((f) => {
        if (f) setFile(f);
        else setError(true);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [fileId, fileProp]);

  const opened = !!(fileId || fileProp);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={fileName}
      size="90%"
      zIndex={Z_INDEX_OVER_FILE_MANAGER_MODAL}
      styles={{
        body: {
          height: "82vh",
          padding: 0,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
        },
      }}
    >
      {loading ? (
        <Center h="100%">
          <Loader size="sm" />
        </Center>
      ) : error ? (
        <Center h="100%">
          <Text c="dimmed">
            {t(
              "watchedFolders.workbench.previewLoadFailed",
              "Could not load file preview.",
            )}
          </Text>
        </Center>
      ) : !file ? (
        <Center h="100%">
          <Loader size="sm" />
        </Center>
      ) : (
        <ViewerProvider>
          <PdfViewerToolbar />
          <Box style={{ flex: 1, minHeight: 0 }}>
            <Suspense
              fallback={
                <Center h="100%">
                  <Loader size="sm" />
                </Center>
              }
            >
              <LocalEmbedPDF file={file} fileName={fileName} />
            </Suspense>
          </Box>
        </ViewerProvider>
      )}
    </Modal>
  );
}
