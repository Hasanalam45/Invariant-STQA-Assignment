# How the report is built

The report has one content source, `content.mjs`. `build.mjs` turns it into two files:
- `../Invariant-STQA-Report.docx`, the Word file;
- `report.html`, which Microsoft Edge prints to `../Invariant-STQA-Report.pdf` using `report.css`.

`architecture.png` is `diagram.html` rendered at 2× scale.

To rebuild after editing `content.mjs`:

```powershell
# one-time: install the docx library outside the project
mkdir D:\Claude-Temp\stqa-report-tools; cd D:\Claude-Temp\stqa-report-tools; npm install docx

cd D:\Hasan-work\STQA-Assignment\report\_build
node build.mjs
& "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe" --headless=new --no-pdf-header-footer --virtual-time-budget=8000 --print-to-pdf="D:\Hasan-work\STQA-Assignment\report\Invariant-STQA-Report.pdf" "file:///D:/Hasan-work/STQA-Assignment/report/_build/report.html"
```

The simpler way to make small edits: open the `.docx` in Word, edit it, and save it as PDF from Word.
