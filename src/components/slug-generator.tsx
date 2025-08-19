"use client";

import * as React from "react";
import {
  Check,
  Copy,
  FolderUp,
  Loader2,
  Sparkles,
  ClipboardCopy,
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
import { generateSlugsForImagesAction } from "@/app/actions";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Image from "next/image";
import { Progress } from "@/components/ui/progress";

interface SlugResult {
  fileName: string;
  slug: string;
  previewUrl: string;
}

export function SlugGenerator() {
  const { toast } = useToast();
  const [maxWords, setMaxWords] = React.useState([5]);
  const [files, setFiles] = React.useState<File[]>([]);
  const [generatedSlugs, setGeneratedSlugs] = React.useState<SlugResult[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [progress, setProgress] = React.useState(0);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = event.target.files;
    if (selectedFiles) {
      // Accept any file that the browser identifies as an image
      setFiles(Array.from(selectedFiles).filter(file => file.type.startsWith('image/')));
      setGeneratedSlugs([]);
      setProgress(0);
    }
  };

  const handleGenerateSlugs = async () => {
    setIsLoading(true);
    setGeneratedSlugs([]);
    setProgress(0);

    if (files.length === 0) {
      toast({
        variant: "destructive",
        title: "Input Missing",
        description: "Please select a folder with images.",
      });
      setIsLoading(false);
      return;
    }

    try {
      const imageSources = await Promise.all(
        files.map(file => {
          return new Promise<{fileName: string, dataUri: string} | null>((resolve) => {
            if (!file.type.startsWith('image/')) {
              resolve(null);
              return;
            }
            const reader = new FileReader();
            reader.onload = () => resolve({ fileName: file.name, dataUri: reader.result as string });
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(file);
          })
        })
      );
      
      const validImageSources = imageSources.filter(Boolean) as {fileName: string, dataUri: string}[];

      if (validImageSources.length === 0) {
        toast({
            variant: "destructive",
            title: "No Valid Images",
            description: "No processable image files were found in your selection.",
        });
        setIsLoading(false);
        return;
      }
      
      const totalFiles = validImageSources.length;
      const fileData = validImageSources.map(src => ({
        fileName: src.fileName,
        imageSource: src.dataUri,
        maxWords: maxWords[0]
      }));

      // This is a simplified simulation of progress.
      // A more complex implementation could use streaming or polling.
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 5, 95));
      }, 500);

      const result = await generateSlugsForImagesAction({ files: fileData });
      
      clearInterval(progressInterval);
      setProgress(100);

      if (result.error && (!result.slugs || result.slugs.length === 0)) {
        toast({
          variant: "destructive",
          title: "Generation Failed",
          description: result.error,
        });
      } else {
        const slugsWithPreviews = (result.slugs || []).map(slugResult => {
            const source = fileData.find(f => f.fileName === slugResult.fileName);
            return {
                ...slugResult,
                previewUrl: source?.imageSource || ''
            }
        });

        setGeneratedSlugs(slugsWithPreviews);

        if (result.error) {
           toast({
            title: "Processing Complete with Some Errors",
            description: result.error,
          });
        } else {
            toast({
                title: "Success!",
                description: `Successfully generated slugs for ${slugsWithPreviews.length} images.`,
            });
        }
      }
    } catch (e) {
      toast({
        variant: "destructive",
        title: "An Error Occurred",
        description: "An unexpected error occurred during file processing. Please try again later.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (slug: string) => {
    navigator.clipboard.writeText(slug);
    toast({ title: "Copied to clipboard!" });
  };
  
  const handleCopyAll = () => {
    if (generatedSlugs.length === 0) return;
    const allSlugs = generatedSlugs.map(r => r.slug).join('\n');
    navigator.clipboard.writeText(allSlugs);
    toast({ title: "All slugs copied to clipboard!" });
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
      {(isLoading || generatedSlugs.length > 0) && (
        <CardFooter className="flex-col items-start">
           {isLoading && (
              <div className="w-full space-y-2 py-4">
                  <Progress value={progress} className="w-full" />
                  <p className="text-sm text-muted-foreground text-center">Analyzing images and generating slugs... This may take a moment for large folders.</p>
              </div>
            )}
          {generatedSlugs.length > 0 && (
            <div className="w-full space-y-4 pt-4">
               <div className="flex justify-between items-center">
                <Label htmlFor="slug-output">Generated Slugs ({generatedSlugs.length} of {files.length})</Label>
                <Button variant="outline" size="sm" onClick={handleCopyAll}>
                  <ClipboardCopy className="mr-2 h-4 w-4" />
                  Copy All
                </Button>
              </div>
              <div className="w-full rounded-md border max-h-96 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Preview</TableHead>
                      <TableHead>File Name</TableHead>
                      <TableHead>Slug</TableHead>
                      <TableHead className="text-right"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {generatedSlugs.map((result) => (
                      <TableRow key={result.fileName}>
                        <TableCell>
                           {result.previewUrl && (
                            <Image
                                src={result.previewUrl}
                                alt={`Preview of ${result.fileName}`}
                                width={64}
                                height={64}
                                className="h-16 w-16 rounded-md object-cover"
                            />
                           )}
                        </TableCell>
                        <TableCell className="font-medium truncate max-w-xs">{result.fileName}</TableCell>
                        <TableCell className="font-code">{result.slug}</TableCell>
                        <TableCell className="text-right">
                          <Button size="icon" variant="ghost" onClick={() => handleCopy(result.slug)}>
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
