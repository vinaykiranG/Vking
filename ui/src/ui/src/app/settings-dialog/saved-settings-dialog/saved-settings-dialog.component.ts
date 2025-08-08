import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { ApiCallsService } from '../../api-calls/api-calls.service';
import { Settings } from '../../../types/settings';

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
  ) { }

  ngOnInit() {
    this.loadSettings();
  }

  loadSettings() {
    this.apiCallsService.getAllSettings().subscribe({
      next: (settings) => {
        this.savedSettingsList = settings;
      },
      error: (err) => {
        console.error('Failed to load saved settings', err);
        this.snackBar.open('Failed to load saved settings.', 'Close', { duration: 3000 });
      }
    });
  }

  onDelete(settingId: string) {
    this.apiCallsService.deleteSetting(settingId).subscribe({
      next: () => {
        this.savedSettingsList = this.savedSettingsList.filter(s => s.id !== settingId);
        this.snackBar.open('Setting deleted.', 'Close', { duration: 2000 });
      },
      error: (err) => {
        console.error('Failed to delete setting', err);
        this.snackBar.open('Failed to delete setting.', 'Close', { duration: 3000 });
      }
    });
  }

  onActivate(settingId: string) {
    this.apiCallsService.activateSetting(settingId).subscribe({
      next: (activatedSetting) => {
        // Find the setting in the list and update its is_active status
        const index = this.savedSettingsList.findIndex(s => s.id === settingId);
        if (index > -1) {
          // Deactivate all others
          this.savedSettingsList.forEach(s => s.is_active = false);
          this.savedSettingsList[index].is_active = true;
        }
        this.snackBar.open('Setting activated.', 'Close', { duration: 2000 });
        // Optionally, close the dialog and refresh the main settings view
        this.dialogRef.close({ applied: true, settings: activatedSetting });
      },
      error: (err) => {
        console.error('Failed to activate setting', err);
        this.snackBar.open('Failed to activate setting.', 'Close', { duration: 3000 });
      }
    });
  }

  closeDialog() {
    this.dialogRef.close();
  }
}
