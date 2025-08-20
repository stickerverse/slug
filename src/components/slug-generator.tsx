"use client";

import * as React from "react";
import {
  Check,
  Copy,
  FolderUp,
  Loader2,
  Sparkles,
  ClipboardCopy,
  AlertTriangle,
  FileImage,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { generateSlugAction } from "@/app/actions";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Image from "next/image";
import { Progress } from "@/components/ui/progress";

type SlugStatus = 'pending' | 'success' | 'error';

interface SlugResult {
  id: string; // Unique identifier for each file
  file: File;
  fileName: string;
  filePath?: string; //webkitRelativePath
  slug: string;
  previewUrl: string;
  status: SlugStatus;
  errorMessage?: string;
}

const CONCURRENT_LIMIT = 10;
const BATCH_DELAY = 100; // ms to wait between batches

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function SlugGenerator() {
  const { toast } = useToast();
  const [maxWords, setMaxWords] = React.useState([5]);
  const [files, setFiles] = React.useState<File[]>([]);
  const [results, setResults] = React.useState<SlugResult[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [progress, setProgress] = React.useState(0);
  const [processedCount, setProcessedCount] = React.useState(0);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files;
    if (selectedFiles) {
      const imageFiles = Array.from(selectedFiles).filter(file => file.type.startsWith('image/'));
      setFiles(imageFiles);
      setResults([]);
      setProgress(0);
      setProcessedCount(0);
    }
  };
  
  const updateResult = (id: string, update: Partial<SlugResult>) => {
     setResults(prev => prev.map(r => r.id === id ? {...r, ...update} : r));
  };

  const handleGenerateSlugs = async () => {
    setIsLoading(true);
    setProcessedCount(0);
    setProgress(0);
    
    if (files.length === 0) {
      toast({
        variant: "destructive",
        title: "Input Missing",
        description: "Please select one or more image files.",
      });
      setIsLoading(false);
      return;
    }

    const filesToProcess = await Promise.all(
        files.map((file, index) => 
            new Promise<{
                id: string;
                file: File;
                dataUri: string;
                previewUrl: string;
             }>((resolve, reject) => {
                const reader = new FileReader();
                const uniqueId = `${file.name}-${file.lastModified}-${file.size}-${index}`;
                reader.onload = () => resolve({
                    id: uniqueId,
                    file, 
                    dataUri: reader.result as string,
                    previewUrl: URL.createObjectURL(file)
                });
                reader.onerror = (err) => reject(err);
                reader.readAsDataURL(file);
            })
        )
    );
    
    setResults(filesToProcess.map(f => ({
        id: f.id,
        file: f.file,
        fileName: f.file.name,
        filePath: (f.file as any).webkitRelativePath || undefined,
        slug: '',
        previewUrl: f.previewUrl,
        status: 'pending'
    })));

    const totalFiles = filesToProcess.length;
    const processQueue = [...filesToProcess];

    const processFile = async (fileData: {id: string, file: File, dataUri: string}) => {
        try {
            const result = await generateSlugAction({
                imageSource: fileData.dataUri,
                maxWords: maxWords[0],
            });

            if (result.error || !result.slug) {
                 updateResult(fileData.id, { status: 'error', slug: "Generation Failed", errorMessage: result.error || "Unknown error" });
            } else {
                 updateResult(fileData.id, { status: 'success', slug: result.slug });
            }
        } catch (e: any) {
             updateResult(fileData.id, { status: 'error', slug: "Generation Failed", errorMessage: e.message });
        } 
    };
    
    const run = async () => {
      let activePromises = 0;
      let fileIndex = 0;

      return new Promise<void>((resolve) => {
        const checkCompletion = () => {
          if (processedCount >= totalFiles) {
            resolve();
          }
        };

        const worker = async () => {
          while (processQueue.length > 0) {
            const currentFile = processQueue.shift();
            if (currentFile) {
              await processFile(currentFile);
              setProcessedCount((prev) => {
                const newCount = prev + 1;
                setProgress((newCount / totalFiles) * 100);
                if (newCount >= totalFiles) {
                  checkCompletion();
                }
                return newCount;
              });
            }
          }
        };

        const startWorkers = () => {
          const workersToStart = Math.min(CONCURRENT_LIMIT, processQueue.length);
          for (let i = 0; i < workersToStart; i++) {
            worker();
          }
        };

        startWorkers();
      });
    };
    
    const workerPool = async () => {
        const queue = [...filesToProcess];

        const processNext = async () => {
            if (queue.length === 0) return;
            const item = queue.shift();
            if (item) {
                await processFile(item);
                setProcessedCount(prev => {
                    const newCount = prev + 1;
                    setProgress(newCount / totalFiles * 100);
                    return newCount;
                });
                await processNext();
            }
        };

        const workers = Array(CONCURRENT_LIMIT).fill(null).map(processNext);
        await Promise.all(workers);
    }


    await workerPool();

    setResults(currentResults => {
        const successCount = currentResults.filter(r => r.status === 'success').length;
        const errorCount = totalFiles - successCount;
    
        toast({
            title: "Processing Complete!",
            description: `Generated ${successCount} slugs. ${errorCount > 0 ? `${errorCount} failed.` : ''}`,
        });
        return currentResults;
    });
    
    setIsLoading(false);
  };


  const handleCopy = (slug: string) => {
    navigator.clipboard.writeText(slug);
    toast({ title: "Copied to clipboard!" });
  };
  
  const handleCopyAll = () => {
    const successfulSlugs = results.filter(r => r.status === 'success').map(r => r.slug);
    if (successfulSlugs.length === 0) return;
    const allSlugs = successfulSlugs.join('\n');
    navigator.clipboard.writeText(allSlugs);
    toast({ title: `Copied ${successfulSlugs.length} slugs to clipboard!` });
  };

  return (
    <Card className="w-full max-w-4xl shadow-lg">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary">
            <Sparkles className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <CardTitle className="font-headline text-3xl">Slugify</CardTitle>
            <CardDescription>
              Generate SEO-friendly slugs for your images using AI. Process a whole folder at once.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <label
            htmlFor="folder-upload"
            className="relative block cursor-pointer rounded-lg border-2 border-dashed border-border p-8 text-center transition-colors hover:border-primary/50 hover:bg-accent/50"
            onClick={() => fileInputRef.current?.click()}
          >
            <FolderUp className="mx-auto mb-4 h-10 w-10 text-muted-foreground" />
            <p className="font-semibold text-foreground">
              Click to select a folder or drop images here
            </p>
            <p className="text-sm text-muted-foreground">
              All image files in the folder will be processed.
            </p>
            {files.length > 0 && (
              <p className="mt-4 rounded-md bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                {files.length} image(s) selected.
              </p>
            )}
          </label>
          <Input
            id="folder-upload"
            ref={fileInputRef}
            type="file"
            className="hidden"
            onChange={handleFileChange}
            multiple
            webkitdirectory=""
            mozdirectory=""
            accept="image/*"
          />
        </div>

        <div className="space-y-3">
          <Label htmlFor="max-words">
            Max Words: <span className="font-bold text-primary">{maxWords[0]}</span>
          </Label>
          <Slider
            id="max-words"
            min={1}
            max={10}
            step={1}
            value={maxWords}
            onValueChange={setMaxWords}
          />
        </div>

        <Button
          onClick={handleGenerateSlugs}
          disabled={isLoading || files.length === 0}
          className="w-full"
          size="lg"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Sparkles className="mr-2 h-5 w-5" />
              Generate Slugs for {files.length > 0 ? `${files.length} images` : 'Images'}
            </>
          )}
        </Button>
      </CardContent>
      {(isLoading || results.length > 0) && (
        <CardFooter className="flex-col items-start">
           {isLoading && (
              <div className="w-full space-y-2 py-4">
                  <Progress value={progress} className="w-full" />
                  <p className="text-sm text-muted-foreground text-center">
                    Processing: {processedCount} of {files.length} images analyzed...
                  </p>
              </div>
            )}
          {results.length > 0 && (
            <div className="w-full space-y-4 pt-4">
               <div className="flex justify-between items-center">
                <Label htmlFor="slug-output">Generated Slugs ({results.filter(r => r.status === 'success').length} of {files.length})</Label>
                <Button variant="outline" size="sm" onClick={handleCopyAll} disabled={results.filter(r => r.status === 'success').length === 0}>
                  <ClipboardCopy className="mr-2 h-4 w-4" />
                  Copy All Successful
                </Button>
              </div>
              <div className="w-full rounded-md border max-h-96 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[80px]">Preview</TableHead>
                      <TableHead>File Name</TableHead>
                      <TableHead>Slug</TableHead>
                      <TableHead className="text-right w-[60px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {results.map((result) => (
                      <TableRow key={result.id} data-status={result.status}>
                        <TableCell>
                           {result.previewUrl ? (
                            <Image
                                src={result.previewUrl}
                                alt={`Preview of ${result.fileName}`}
                                width={64}
                                height={64}
                                className="h-16 w-16 rounded-md object-cover"
                            />
                           ) : <div className="h-16 w-16 rounded-md bg-muted flex items-center justify-center"><FileImage className="w-8 h-8 text-muted-foreground"/></div> }
                        </TableCell>
                        <TableCell className="font-medium truncate max-w-xs align-top pt-5">
                          <div>{result.fileName}</div>
                          {result.filePath && <div className="text-xs text-muted-foreground truncate">{result.filePath}</div>}
                        </TableCell>
                        <TableCell className="font-code align-top pt-5">
                            {result.status === 'pending' && <div className="flex items-center text-muted-foreground"><Loader2 className="mr-2 h-4 w-4 animate-spin" /><span>Pending...</span></div>}
                            {result.status === 'success' && result.slug}
                            {result.status === 'error' && <div className="text-destructive flex items-center"><AlertTriangle className="mr-2 h-4 w-4" /><span>{result.slug}</span></div>}
                        </TableCell>
                        <TableCell className="text-right align-top pt-4">
                          <Button size="icon" variant="ghost" onClick={() => handleCopy(result.slug)} disabled={result.status !== 'success'}>
                             <Copy className="h-4 w-4" />
                             <span className="sr-only">Copy slug</span>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </CardFooter>
      )}
    </Card>
  );
}
