param([string]$Root)
$ErrorActionPreference = "Stop"
# Set DPI awareness on the UI thread before creating any native window.
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class AbyssDisplay {
    [DllImport("user32.dll")]
    public static extern IntPtr SetThreadDpiAwarenessContext(IntPtr context);
}
"@
[void][AbyssDisplay]::SetThreadDpiAwarenessContext([IntPtr](-4))
Add-Type -AssemblyName System.Windows.Forms
$libs=Join-Path $Root 'vendor/webview'
$env:PATH="$libs;$env:PATH"
[void][Reflection.Assembly]::LoadFrom((Join-Path $libs 'Microsoft.Web.WebView2.Core.dll'))
[void][Reflection.Assembly]::LoadFrom((Join-Path $libs 'Microsoft.Web.WebView2.WinForms.dll'))
$form=New-Object Windows.Forms.Form
$form.Text='深渊酒馆'
$form.ClientSize=New-Object Drawing.Size(1280,850)
$form.StartPosition='CenterScreen'
$view=New-Object Microsoft.Web.WebView2.WinForms.WebView2
$settings=New-Object Microsoft.Web.WebView2.WinForms.CoreWebView2CreationProperties
$settings.UserDataFolder=Join-Path $env:LOCALAPPDATA 'AbyssTavern/GameData'
$view.CreationProperties=$settings
$view.Dock='Fill'
$form.Controls.Add($view)
$view.add_CoreWebView2InitializationCompleted({
 param($sender,$eventArgs)
 if(!$eventArgs.IsSuccess){[Windows.Forms.MessageBox]::Show($eventArgs.InitializationException.Message);$form.Close();return}
 $sender.CoreWebView2.Settings.UserAgent += ' AbyssDesktop'
 $sender.CoreWebView2.add_DocumentTitleChanged({if($view.CoreWebView2.DocumentTitle -eq 'ABYSS_EXIT_REQUEST'){$form.Close()}})
 $sender.CoreWebView2.Navigate(([Uri](Join-Path $Root 'index.html')).AbsoluteUri)
})
$form.add_Shown({[void]$view.EnsureCoreWebView2Async($null)})
[Windows.Forms.Application]::Run($form)
$view.Dispose()
$form.Dispose()
