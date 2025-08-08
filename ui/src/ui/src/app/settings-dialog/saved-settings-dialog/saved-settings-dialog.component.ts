// ui/src/ui/src/app/settings-dialog/saved-settings-dialog/saved-settings-dialog.component.ts
// ... imports
import { CommonModule } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ApiCallsService } from '../../api-calls/api-calls.service';
import { UserSetting } from '../../api-calls/api-calls.service.interface'; // Import UserSetting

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
  savedSettingsList: UserSetting[] = [];

  constructor(
    private snackBar: MatSnackBar,
    public dialogRef: MatDialogRef<SavedSettingsDialogComponent>,
    private apiCallsService: ApiCallsService,
    @Inject(MAT_DIALOG_DATA) public data: { userId: string }
  ) { }

  ngOnInit() {
    this.loadSavedSettingsList();
  }

  loadSavedSettingsList() {
    this.apiCallsService.getSavedSettings(this.data.userId).subscribe(
      (list: UserSetting[]) => {
        this.savedSettingsList = list;
      },
      (error) => {
        console.error('Failed to load saved settings:', error);
        this.snackBar.open('Failed to load saved settings.', 'Close', { duration: 2000 });
      }
    );
  }

  deleteSavedSetting(settingId: string) {
    this.apiCallsService.deleteSavedSetting(this.data.userId, settingId).subscribe(
      () => {
        this.snackBar.open('Setting deleted!', 'Close', { duration: 2000 });
        this.loadSavedSettingsList(); // Reload the list after deletion
      },
      (error) => {
        console.error('Failed to delete setting:', error);
        this.snackBar.open('Failed to delete setting.', 'Close', { duration: 2000 });
      }
    );
  }

  applySavedSetting(setting: UserSetting) {
    this.apiCallsService.saveCurrentSettings(this.data.userId, setting).subscribe(
      () => {
        this.snackBar.open('Applied saved setting!', 'Close', { duration: 2000 });
        this.dialogRef.close({ applied: true, settings: setting }); // Pass applied setting back
      },
      (error) => {
        console.error('Failed to apply setting:', error);
        this.snackBar.open('Failed to apply setting.', 'Close', { duration: 2000 });
      }
    );
  }

  closeDialog() {
    this.dialogRef.close();
  }
}
