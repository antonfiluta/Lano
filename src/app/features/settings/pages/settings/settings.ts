import { Component } from '@angular/core';
import { AppearanceSection } from '@features/settings/ui/appearance-section/appearance-section';
import { DangerZone } from '@features/settings/ui/danger-zone/danger-zone';
import { ProfileSection } from '@features/settings/ui/profile-section/profile-section';
import { SecuritySection } from '@features/settings/ui/security-section/security-section';

@Component({
  selector: 'app-settings',
  imports: [ProfileSection, AppearanceSection, SecuritySection, DangerZone],
  templateUrl: './settings.html',
  styleUrl: './settings.css',
})
export class Settings {}
