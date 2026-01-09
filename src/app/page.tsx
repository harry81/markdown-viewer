"use client";

import { useState, useEffect, useMemo, useRef } from 'react';
import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { Palette, Code, Download, FileType, Bold, Italic, Strikethrough, Link as LinkIcon, Heading2, Pilcrow, Quote, List, ListOrdered } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import '@/styles/markdown-theme.css';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';


const initialMarkdown = `# 마크다운 실시간 뷰어

이곳에 마크다운을 입력하면 실시간으로 변환된 결과를 볼 수 있습니다.

## 주요 기능

- **실시간 미리보기**: 마크다운 문법이 바로 HTML로!
- **테마 변경**: 라이트, 다크 테마를 지원합니다.
- **CSS 커스터마이징**: 나만의 스타일을 적용해보세요.
- **HTML 내보내기**: 작업물을 HTML 파일로 저장할 수 있습니다.

### 예제 코드

\'\'\'javascript
function greet(name) {
  return \`Hello, \${name}!\`;
}
console.log(greet('World'));
\'\'\'

> 인용문도 멋지게 표시됩니다.

- 목록 1
- 목록 2
  - 중첩 목록
`;

type Theme = 'light' | 'dark';

export default function Home() {
  const [markdown, setMarkdown] = useState(initialMarkdown);
  const [customCss, setCustomCss] = useState('');
  const [theme, setTheme] = useState<Theme>('light');
  const [isClient, setIsClient] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const parsedHtml = useMemo(() => {
    if (!isClient) return '';
    const rawHtml = marked.parse(markdown) as string;
    return DOMPurify.sanitize(rawHtml);
  }, [markdown, isClient]);
  
  const getMarkdownThemeCss = () => {
    let styles = '';
    const styleSheets = Array.from(document.styleSheets);
    const themeSheet = styleSheets.find(sheet => sheet.href?.includes('markdown-theme.css'));
    
    if (themeSheet) {
      try {
        const rules = Array.from(themeSheet.cssRules || themeSheet.rules);
        styles = rules.map(rule => rule.cssText).join('\n');
      } catch (e) {
        console.error("Could not read CSS rules from stylesheet.", e);
        styles = '/* Could not read theme styles */';
      }
    }
    return styles;
  }
  
  const handleExportHtml = () => {
    if (!isClient) return;

    const markdownThemeCss = getMarkdownThemeCss();
    const content = `
      <!DOCTYPE html>
      <html lang="ko">
      <head>
        <meta charset="UTF-8">
        <title>Markdown Export</title>
        <style>${markdownThemeCss}</style>
        <style>${customCss}</style>
      </head>
      <body>
        <main class="markdown-body ${theme}">
          ${parsedHtml}
        </main>
      </body>
      </html>
    `;
    const blob = new Blob([content], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'export.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  const applyStyle = (style: 'bold' | 'italic' | 'strike' | 'h2' | 'p' | 'quote' | 'code' | 'ul' | 'ol' | 'link') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = markdown.substring(start, end);

    let prefix = '';
    let suffix = '';
    let textToInsert = selectedText;

    switch (style) {
      case 'bold':
        prefix = '**';
        suffix = '**';
        break;
      case 'italic':
        prefix = '*';
        suffix = '*';
        break;
      case 'strike':
        prefix = '~~';
        suffix = '~~';
        break;
      case 'h2':
        prefix = '## ';
        break;
      case 'p':
        prefix = '';
        suffix = '\n\n';
        break;
      case 'quote':
        prefix = '> ';
        break;
      case 'code':
        if (selectedText.includes('\n')) {
          prefix = '```\n';
          suffix = '\n```';
        } else {
          prefix = '`';
          suffix = '`';
        }
        break;
      case 'ul':
        prefix = '- ';
        break;
      case 'ol':
        prefix = '1. ';
        break;
      case 'link':
        prefix = '[';
        suffix = '](url)';
        break;
    }
    
    let newText;
    if (selectedText) {
      newText = `${markdown.substring(0, start)}${prefix}${selectedText}${suffix}${markdown.substring(end)}`;
      setMarkdown(newText);
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + prefix.length, start + prefix.length + selectedText.length);
      }, 0);
    } else {
        const currentLineStart = markdown.lastIndexOf('\n', start - 1) + 1;
        const currentLineEnd = markdown.indexOf('\n', start);
        const lineEndPos = currentLineEnd === -1 ? markdown.length : currentLineEnd;
        const currentLine = markdown.substring(currentLineStart, lineEndPos);

        newText = `${markdown.substring(0, currentLineStart)}${prefix}${currentLine}${suffix}${markdown.substring(lineEndPos)}`;
        setMarkdown(newText);
        setTimeout(() => {
            textarea.focus();
            const newCursorPos = currentLineStart + prefix.length + currentLine.length;
            textarea.setSelectionRange(newCursorPos, newCursorPos);
        }, 0);
    }
  };

  const Toolbar = () => (
    <div className="flex items-center gap-1 p-2 border-b bg-card">
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" onClick={() => applyStyle('bold')}><Bold className="w-4 h-4" /></Button>
          </TooltipTrigger>
          <TooltipContent>굵게</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" onClick={() => applyStyle('italic')}><Italic className="w-4 h-4" /></Button>
          </TooltipTrigger>
          <TooltipContent>기울임꼴</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" onClick={() => applyStyle('strike')}><Strikethrough className="w-4 h-4" /></Button>
          </TooltipTrigger>
          <TooltipContent>취소선</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" onClick={() => applyStyle('h2')}><Heading2 className="w-4 h-4" /></Button>
          </TooltipTrigger>
          <TooltipContent>제목2</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" onClick={() => applyStyle('p')}><Pilcrow className="w-4 h-4" /></Button>
          </TooltipTrigger>
          <TooltipContent>단락</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" onClick={() => applyStyle('quote')}><Quote className="w-4 h-4" /></Button>
          </TooltipTrigger>
          <TooltipContent>인용</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" onClick={() => applyStyle('ul')}><List className="w-4 h-4" /></Button>
          </TooltipTrigger>
          <TooltipContent>순서 없는 목록</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" onClick={() => applyStyle('ol')}><ListOrdered className="w-4 h-4" /></Button>
          </TooltipTrigger>
          <TooltipContent>순서 있는 목록</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" onClick={() => applyStyle('code')}><Code className="w-4 h-4" /></Button>
          </TooltipTrigger>
          <TooltipContent>코드</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" onClick={() => applyStyle('link')}><LinkIcon className="w-4 h-4" /></Button>
          </TooltipTrigger>
          <TooltipContent>링크</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );

  return (
    <div className="flex flex-col h-screen bg-background text-foreground overflow-hidden">
      <header className="flex items-center justify-between p-2 border-b shrink-0 md:p-3">
        <div className="flex items-center gap-3">
          <FileType className="w-7 h-7 text-primary" />
          <h1 className="text-xl font-bold font-headline">마크다운 실시간 뷰어</h1>
        </div>
        <div className="flex items-center gap-2">
          <Select value={theme} onValueChange={(value: Theme) => setTheme(value)}>
            <SelectTrigger className="w-[130px]">
              <div className="flex items-center">
                <Palette className="w-4 h-4 mr-2" />
                <SelectValue placeholder="테마 선택" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="light">라이트 테마</SelectItem>
              <SelectItem value="dark">다크 테마</SelectItem>
            </SelectContent>
          </Select>

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Code className="w-4 h-4 mr-2" />
                CSS 수정
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>사용자 정의 CSS</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <Label htmlFor="custom-css" className="text-left">
                  미리보기 스타일에 적용할 CSS를 입력하세요.
                </Label>
                <Textarea
                  id="custom-css"
                  value={customCss}
                  onChange={(e) => setCustomCss(e.target.value)}
                  className="h-64 font-code bg-secondary"
                  placeholder=".markdown-body h1 { color: red; }"
                />
              </div>
              <DialogFooter>
                <DialogClose asChild>
                  <Button type="button">저장</Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button onClick={handleExportHtml}>
            <Download className="w-4 h-4 mr-2" />
            HTML 내보내기
          </Button>
        </div>
      </header>

      <main className="flex-1 grid md:grid-cols-2 gap-4 p-4 overflow-auto">
        <div className="flex flex-col gap-2 h-full">
          <Label htmlFor="markdown-input" className="font-semibold text-muted-foreground">Markdown 입력</Label>
          <Card className="flex-1 h-full shadow-inner flex flex-col">
            <Toolbar />
            <CardContent className="p-0 h-full flex-1">
              <Textarea
                ref={textareaRef}
                id="markdown-input"
                value={markdown}
                onChange={(e) => setMarkdown(e.target.value)}
                className="h-full w-full resize-none border-0 rounded-lg rounded-t-none p-4 font-code text-base focus-visible:ring-0 bg-card"
                placeholder="여기에 마크다운을 입력하세요..."
              />
            </CardContent>
          </Card>
        </div>
        <div className="flex flex-col gap-2 h-full">
          <Label className="font-semibold text-muted-foreground">미리보기</Label>
          <Card className="flex-1 overflow-auto shadow-inner">
            <style>{customCss}</style>
            <div
              className={`markdown-body ${theme} p-6`}
              dangerouslySetInnerHTML={{ __html: parsedHtml }}
            />
          </Card>
        </div>
      </main>
    </div>
  );
}

    