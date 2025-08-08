import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { SettingsDialogComponent } from './settings-dialog.component';
import { ApiCallsService } from '../api-calls/api-calls.service';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { FormsModule } from '@angular/forms';
import { Settings } from 'src/types/settings';

describe('SettingsDialogComponent', () => {
  let component: SettingsDialogComponent;
  let fixture: ComponentFixture<SettingsDialogComponent>;
  let apiCallsServiceSpy: jasmine.SpyObj<ApiCallsService>;
  let snackBarSpy: jasmine.SpyObj<MatSnackBar>;
  let dialogRefSpy: jasmine.SpyObj<MatDialogRef<SettingsDialogComponent>>;
  let dialogSpy: jasmine.SpyObj<MatDialog>;

  beforeEach(async () => {
    apiCallsServiceSpy = jasmine.createSpyObj('ApiCallsService', ['createSetting', 'getCurrentSetting']);
    snackBarSpy = jasmine.createSpyObj('MatSnackBar', ['open']);
    dialogRefSpy = jasmine.createSpyObj('MatDialogRef', ['close']);
    dialogSpy = jasmine.createSpyObj('MatDialog', ['open']);

    await TestBed.configureTestingModule({
      imports: [SettingsDialogComponent, NoopAnimationsModule, FormsModule],
      providers: [
        { provide: ApiCallsService, useValue: apiCallsServiceSpy },
        { provide: MatSnackBar, useValue: snackBarSpy },
        { provide: MatDialogRef, useValue: dialogRefSpy },
        { provide: MatDialog, useValue: dialogSpy },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SettingsDialogComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call createSetting onSave and close the dialog', () => {
    // Arrange
    const newSetting: { logo_name: string; color: string } = {
      logo_name: 'Test Logo',
      color: '#ff0000',
    };
    const savedSetting: Settings = { ...newSetting, id: '1', is_active: true, created_at: new Date().toISOString() };

    component.logo_name = newSetting.logo_name;
    component.color = newSetting.color;

    apiCallsServiceSpy.createSetting.and.returnValue(of(savedSetting));

    // Act
    component.onSave();

    // Assert
    expect(apiCallsServiceSpy.createSetting).toHaveBeenCalledWith(newSetting);
    expect(snackBarSpy.open).toHaveBeenCalledWith('Settings saved successfully!', 'Close', jasmine.any(Object));
    expect(dialogRefSpy.close).toHaveBeenCalledWith({ saved: true });
  });

  it('should load current setting on init', () => {
    // Arrange
    const currentSetting: Settings = { id: '1', logo_name: 'Current Logo', color: '#00ff00', is_active: true, created_at: new Date().toISOString() };
    apiCallsServiceSpy.getCurrentSetting.and.returnValue(of(currentSetting));

    // Act
    fixture.detectChanges(); // triggers ngOnInit

    // Assert
    expect(apiCallsServiceSpy.getCurrentSetting).toHaveBeenCalled();
    expect(component.logo_name).toBe(currentSetting.logo_name);
    expect(component.color).toBe(currentSetting.color);
  });
});
