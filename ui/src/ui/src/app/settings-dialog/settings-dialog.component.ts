import { CommonModule } from '@angular/common';
import { Component, ElementRef, Inject, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { SavedSettingsDialogComponent } from './saved-settings-dialog/saved-settings-dialog.component';
import { ApiCallsService } from '../api-calls/api-calls.service';
import { Settings } from 'src/types/settings';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';

@Component({
  selector: 'app-settings-dialog',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatDividerModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatTooltipModule,
    MatSnackBarModule,
    MatCardModule,
    MatDialogModule,
    SavedSettingsDialogComponent,
  ],
  templateUrl: './settings-dialog.component.html',
  styleUrl: './settings-dialog.component.css',
})
export class SettingsDialogComponent implements OnInit {
  logo_name = '';
  color = '#3f51b5';

  // These seem to be for a dynamic theme, we can leave them for now
  currentBrandName = '';
  currentLogo = '';
  currentPrimaryColor = '#3f51b5';

  @ViewChild('logoInput') logoInput!: ElementRef;

  constructor(
    private snackBar: MatSnackBar,
    public dialogRef: MatDialogRef<SettingsDialogComponent>,
    private dialog: MatDialog,
    private apiCallsService: ApiCallsService
  ) {}

  ngOnInit() {
    this.loadCurrentSetting();
  }

  loadCurrentSetting() {
    this.apiCallsService.getCurrentSetting().pipe(
      catchError(error => {
        // If no active setting is found (404), we can just ignore it.
        if (error.status !== 404) {
          console.error('Failed to load current setting', error);
          this.snackBar.open('Failed to load current settings.', 'Close', { duration: 3000 });
        }
        return of(null);
      })
    ).subscribe((setting: Settings | null) => {
      if (setting) {
        this.logo_name = setting.logo_name;
        this.color = setting.color;
        this.currentBrandName = setting.logo_name;
        this.currentPrimaryColor = setting.color;
        this.applyDynamicTheme();
      }
    });
  }

  openSavedSettingsDialog() {
    this.dialog
      .open(SavedSettingsDialogComponent, {
        width: '600px',
      })
      .afterClosed()
      .subscribe(result => {
        if (result?.applied && result.settings) {
          this.logo_name = result.settings.logo_name;
          this.color = result.settings.color;
          this.currentBrandName = result.settings.logo_name;
          this.currentPrimaryColor = result.settings.color;
          this.applyDynamicTheme();
        }
      });
  }

  // The logo upload functionality is not connected to the backend yet,
  // as the backend expects a logo_name string.
  onLogoSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      console.log('Logo selected:', file.name);
      // For now, we are not uploading the logo, just noting its selection.
      // In a future implementation, this would upload to GCS and get a name.
      this.snackBar.open(`Logo "${file.name}" selected. Save to create setting.`, 'Close', {
        duration: 3000,
      });
    }
  }

  onSave() {
    const settingData = {
      logo_name: this.logo_name,
      color: this.color,
    };

    this.apiCallsService.createSetting(settingData).subscribe({
      next: (savedSetting) => {
        this.snackBar.open('Settings saved successfully!', 'Close', {
          duration: 3000,
          horizontalPosition: 'center',
        });
        this.currentBrandName = savedSetting.logo_name;
        this.currentPrimaryColor = savedSetting.color;
        this.applyDynamicTheme();
        this.dialogRef.close({ saved: true });
      },
      error: (error) => {
        console.error('Failed to save settings', error);
        this.snackBar.open('Failed to save settings. Please try again.', 'Close', {
          duration: 3000,
        });
      }
    });
  }

  // The reset functionality is simplified to just clear the form.
  resetSettings() {
    this.logo_name = '';
    this.color = '#3f51b5';
    this.snackBar.open('Form has been reset.', 'Close', {
      duration: 3000,
      horizontalPosition: 'center',
    });
  }

  // This method is for dynamic theming and can be kept as is.
  applyDynamicTheme() {
    let styleElement = document.getElementById(
      'dynamic-theme-styles'
    ) as HTMLStyleElement;
    if (!styleElement) {
      styleElement = document.createElement('style');
      styleElement.id = 'dynamic-theme-styles';
      document.head.appendChild(styleElement);
    }
    const color = this.currentPrimaryColor || '#3f51b5';
    const hexToRgb = (hex: string) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result
        ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16),
          }
        : null;
    };
    const rgb = hexToRgb(color);
    if (rgb) {
      styleElement.innerHTML = `
        :root {
          --primary-color: ${color};
          --primary-color-rgb: ${rgb.r}, ${rgb.g}, ${rgb.b};
        }
        /* ... (theme styles) ... */
      `;
    }
  }
}
