# Keep the snapshot in memory. Return the selected RGB in the low 24 bits
# of the Windows exit status so console output cannot corrupt the result.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[Windows.Forms.Application]::EnableVisualStyles()
$bounds = [Windows.Forms.SystemInformation]::VirtualScreen
$image = [Drawing.Bitmap]::new($bounds.Width, $bounds.Height, [Drawing.Imaging.PixelFormat]::Format32bppRgb)
$capture = [Drawing.Graphics]::FromImage($image)
try {
    $capture.CopyFromScreen($bounds.Location, [Drawing.Point]::Empty, $bounds.Size)
} finally { $capture.Dispose() }

$form = [Windows.Forms.Form]::new()
$form.Text = 'Zotero Themes - Eyedropper'
$form.FormBorderStyle = 'None'
$form.StartPosition = 'Manual'
$form.AutoScaleMode = 'None'
$form.Bounds = $bounds
$form.ShowInTaskbar = $false
$form.TopMost = $true
$form.KeyPreview = $true
$form.Tag = 0
$canvas = [Windows.Forms.PictureBox]::new()
$canvas.Dock = 'Fill'
$canvas.Image = $image
$form.Controls.Add($canvas)
$font = [Drawing.Font]::new('Consolas', 11, [Drawing.FontStyle]::Bold)
$outline = [Drawing.Pen]::new([Drawing.Color]::White, 3)
$nib = [Drawing.Point[]]@(
    [Drawing.Point]::new(0,0), [Drawing.Point]::new(2,-6),
    [Drawing.Point]::new(11,-15), [Drawing.Point]::new(9,-17),
    [Drawing.Point]::new(11,-19), [Drawing.Point]::new(14,-17),
    [Drawing.Point]::new(19,-22), [Drawing.Point]::new(22,-22),
    [Drawing.Point]::new(22,-19), [Drawing.Point]::new(17,-14),
    [Drawing.Point]::new(19,-11), [Drawing.Point]::new(17,-9),
    [Drawing.Point]::new(15,-11), [Drawing.Point]::new(6,-2)
)
function Get-HexColor([Drawing.Point]$point) {
    return '#{0:X6}' -f ($image.GetPixel($point.X, $point.Y).ToArgb() -band 0xffffff)
}
function Update-Lens([Drawing.Point]$point) {
    if (!$canvas.ClientRectangle.Contains($point)) { return }
    $screen = [Windows.Forms.Screen]::FromPoint($canvas.PointToScreen($point)).Bounds
    $x = $point.X + 30
    $y = $point.Y + 22
    if ($x + 128 -gt $screen.Right - $bounds.X) { $x = $point.X - 154 }
    if ($y + 156 -gt $screen.Bottom - $bounds.Y) { $y = $point.Y - 174 }
    if ($canvas.Tag) { $canvas.Invalidate($canvas.Tag.area) }
    $lens = [Drawing.Rectangle]::new($x, $y, 125, 151)
    $area = [Drawing.Rectangle]::Union($lens, [Drawing.Rectangle]::new(($point.X-4),($point.Y-26),32,32))
    $canvas.Tag = @{ point=$point; lens=$lens; area=$area }
    $canvas.Invalidate($area)
}
$canvas.add_Paint({
    param($sender, $e)
    if (!$canvas.Tag) { return }
    $p = $canvas.Tag.point
    $g = $e.Graphics
    $g.TranslateTransform($canvas.Tag.lens.X, $canvas.Tag.lens.Y)
    $g.FillRectangle([Drawing.Brushes]::Black,0,0,125,151)
    $g.InterpolationMode = 'NearestNeighbor'
    $g.PixelOffsetMode = 'Half'
    $g.DrawImage($image,[Drawing.Rectangle]::new(2,2,121,121),($p.X-5),($p.Y-5),11,11,[Drawing.GraphicsUnit]::Pixel)
    $g.PixelOffsetMode = 'Default'
    $g.DrawRectangle([Drawing.Pens]::White,56,56,12,12)
    $g.DrawRectangle([Drawing.Pens]::Black,57,57,10,10)
    $g.DrawString((Get-HexColor $p),$font,[Drawing.Brushes]::White,29,127)
    $g.ResetTransform()
    $g.TranslateTransform($p.X,$p.Y)
    $g.SmoothingMode = 'AntiAlias'
    $g.DrawPolygon($outline,$nib)
    $g.FillPolygon([Drawing.Brushes]::Black,$nib)
    $g.DrawLine([Drawing.Pens]::White,4, -5, 12, -13)
})
$canvas.add_MouseMove({ param($sender,$e) Update-Lens $e.Location })
$canvas.add_MouseClick({
    param($sender,$e)
    if ($e.Button -eq 'Left' -and $canvas.ClientRectangle.Contains($e.Location)) {
        $form.Tag = 0x5A000000 -bor ($image.GetPixel($e.X, $e.Y).ToArgb() -band 0xFFFFFF)
    }
    $form.Close()
})
$form.add_KeyDown({ param($sender,$e) if ($e.KeyCode -eq 'Escape') { $form.Close() } })
$form.add_Deactivate({ $form.Close() })
$form.add_Shown({
    $form.Activate()
    Update-Lens $canvas.PointToClient([Windows.Forms.Cursor]::Position)
})
$timeout = [Windows.Forms.Timer]::new()
$timeout.Interval = 120000
$timeout.add_Tick({ $form.Close() })
try {
    $timeout.Start()
    [Windows.Forms.Cursor]::Hide()
    [void]$form.ShowDialog()
    $result = $form.Tag
} finally {
    [Windows.Forms.Cursor]::Show()
    $timeout.Dispose()
    $form.Dispose()
    $font.Dispose()
    $outline.Dispose()
    $image.Dispose()
}
exit $result
