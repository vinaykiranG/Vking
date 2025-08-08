import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { ApiCallsService } from '../../api-calls/api-calls.service';
import { Settings } from 'src/types/settings';

@Component({
  selector: 'app-saved-settings-dialog',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    MatSnackBarModule,
    MatCardModule,
    MatDialogModule,
    MatChipsModule,
  ],
  templateUrl: './saved-settings-dialog.component.html',
})
export class SavedSettingsDialogComponent implements OnInit {
  savedSettingsList: Settings[] = [];

  constructor(
    private snackBar: MatSnackBar,
    public dialogRef: MatDialogRef<SavedSettingsDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: { currentSettings: any },
    private apiCallsService: ApiCallsService
  ) {}

  ngOnInit() {
    this.loadSettings();
  }

  loadSettings() {
    this.apiCallsService.getAllSettings().subscribe({
      next: (settings) => {
        this.savedSettingsList = settings;
      },
      error: (error) => {
        console.error('Failed to load saved settings', error);
        this.snackBar.open('Failed to load saved settings.', 'Close', {
          duration: 3000,
        });
      },
    });
  }

  onDelete(settingId: string) {
    this.apiCallsService.deleteSetting(settingId).subscribe({
      next: () => {
        this.savedSettingsList = this.savedSettingsList.filter(
          (setting) => setting.id !== settingId
        );
        this.snackBar.open('Setting deleted successfully.', 'Close', {
          duration: 2000,
        });
      },
      error: (error) => {
        console.error('Failed to delete setting', error);
        this.snackBar.open('Failed to delete setting.', 'Close', {
          duration: 3000,
        });
      },
    });
  }

  onActivate(settingId: string) {
    this.apiCallsService.activateSetting(settingId).subscribe({
      next: (activatedSetting) => {
        this.snackBar.open('Setting activated!', 'Close', { duration: 2000 });
        // Close the dialog and pass back the activated setting
        // The parent component can then use this to update its state.
        this.dialogRef.close({ applied: true, settings: activatedSetting });
      },
      error: (error) => {
        console.error('Failed to activate setting', error);
        this.snackBar.open('Failed to activate setting.', 'Close', {
          duration: 3000,
        });
      },
    });
  }

  closeDialog() {
    this.dialogRef.close();
  }
}
