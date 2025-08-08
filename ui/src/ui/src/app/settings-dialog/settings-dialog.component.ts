// ui/src/ui/src/app/settings-dialog/settings-dialog.component.ts
// ... imports
import { CommonModule } from '@angular/common';
import { Component, ElementRef, Inject, OnInit, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ApiCallsService } from '../api-calls/api-calls.service';
import { UserSetting, GetUserSettingsResponse } from '../api-calls/api-calls.service.interface'; // Import UserSetting
import { SavedSettingsDialogComponent } from './saved-settings-dialog/saved-settings-dialog.component';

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
  ],
  templateUrl: './settings-dialog.component.html',
  styleUrl: './settings-dialog.component.css',
})
export class SettingsDialogComponent implements OnInit {
  brandName = '';
  logoPreview = '';
  primaryColor = '#3f51b5';
  currentBrandName = '';
  currentLogo = '';
  currentPrimaryColor = '#3f51b5';

  @ViewChild('logoInput') logoInput!: ElementRef;

  constructor(
    private snackBar: MatSnackBar,
    public dialogRef: MatDialogRef<SettingsDialogComponent>,
    private dialog: MatDialog,
    private apiCallsService: ApiCallsService,
    @Inject(MAT_DIALOG_DATA) public data: { userId: string }
  ) { }

  ngOnInit() {
    this.loadPersonalizationSettings();
  }

  onLogoSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        this.logoPreview = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  loadPersonalizationSettings() {
    this.apiCallsService.getSettings(this.data.userId).subscribe(
      (response: GetUserSettingsResponse) => {
        if (response && response.current_settings) {
          const settings = response.current_settings;
          this.brandName = settings.brandName || '';
          this.logoPreview = settings.logo || '';
          this.primaryColor = settings.primaryColor || '#3f51b5';
          this.applyDynamicTheme();
        }
      },
      (error) => {
        console.error('Failed to load settings:', error);
        this.snackBar.open('Failed to load settings.', 'Close', { duration: 3000 });
      }
    );
  }

  saveSettings() {
    const settings: UserSetting = {
      brandName: this.brandName,
      logo: this.logoPreview,
      primaryColor: this.primaryColor,
    };
    this.apiCallsService.saveCurrentSettings(this.data.userId, settings).subscribe(
      () => {
        this.snackBar.open('Settings saved successfully!', 'Close', { duration: 3000 });
        this.applyDynamicTheme();
        this.dialogRef.close();
      },
      (error) => {
        console.error('Failed to save settings:', error);
        this.snackBar.open('Failed to save settings.', 'Close', { duration: 3000 });
      }
    );
  }

  resetSettings() {
    // Reset to defaults (local UI state)
    this.brandName = '';
    this.logoPreview = '';
    this.primaryColor = '#3f51b5';
    this.currentBrandName = '';
    this.currentLogo = '';
    this.currentPrimaryColor = '#3f51b5';
    this.applyDynamicTheme();

    // Optionally, you might want to delete the current settings from Firestore here
    // this.apiCallsService.saveCurrentSettings(this.data.userId, { brandName: '', logo: '', primaryColor: '' }).subscribe();

    this.snackBar.open('Settings reset to default!', 'Close', { duration: 3000 });
    this.dialogRef.close();
  }

  openSavedSettingsDialog() {
    this.dialog.open(SavedSettingsDialogComponent, {
      width: '800px',
      data: { userId: this.data.userId }
    }).afterClosed().subscribe(result => {
      if (result && result.applied) {
        // If a saved setting was applied, update current settings in this dialog
        this.brandName = result.settings.brandName;
        this.logoPreview = result.settings.logo;
        this.primaryColor = result.settings.primaryColor;
        this.applyDynamicTheme();
      }
    });
  }

  applyDynamicTheme() {
    let styleElement = document.getElementById('dynamic-theme-styles') as HTMLStyleElement;
    if (!styleElement) {
      styleElement = document.createElement('style');
      styleElement.id = 'dynamic-theme-styles';
      document.head.appendChild(styleElement);
    }
    const color = this.primaryColor || '#3f51b5'; // Use this.primaryColor for current theme
    const hexToRgb = (hex: string) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
      } : null;
    };
    const rgb = hexToRgb(color);
    if (rgb) {
      styleElement.innerHTML = `
        :root {
          --primary-color: ${color};
          --primary-color-rgb: ${rgb.r}, ${rgb.g}, ${rgb.b};
        }
        .mat-toolbar.mat-primary {
          background-color: ${color} !important;
        }
        .mat-button.mat-primary,
        .mat-icon-button.mat-primary,
        .mat-stroked-button.mat-primary {
          color: ${color} !important;
        }
        .mat-flat-button.mat-primary,
        .mat-raised-button.mat-primary,
        .mat-fab.mat-primary,
        .mat-mini-fab.mat-primary {
          background-color: ${color} !important;
        }
        .mat-stroked-button.mat-primary {
          border-color: ${color} !important;
        }
        .mat-form-field.mat-focused .mat-form-field-label {
          color: ${color} !important;
        }
        .mat-form-field.mat-focused .mat-form-field-ripple {
          background-color: ${color} !important;
        }
        .mat-checkbox-checked .mat-checkbox-background {
          background-color: ${color} !important;
        }
        .mat-button-toggle-checked {
          background-color: ${color} !important;
          color: #fff !important;
        }
      `;
    }
  }
}
