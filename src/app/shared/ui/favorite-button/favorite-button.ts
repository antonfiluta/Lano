import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-favorite-button',
  templateUrl: './favorite-button.html',
  styleUrl: './favorite-button.css',
})
export class FavoriteButton {
  public readonly isFavorite = input.required<boolean>();
  public readonly label = input('board');
  public readonly toggled = output<void>();

  protected onClick(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.toggled.emit();
  }
}
