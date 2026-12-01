import { Component, inject, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Sidebar } from '../../ui/sidebar/sidebar';
import { Header } from '../../ui/header/header';
import { BoardStore } from '@core/stores/board.store';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, Sidebar, Header],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
})
export class MainLayout implements OnInit {
  private readonly boardStore = inject(BoardStore);

  ngOnInit(): void {
    void this.boardStore.load();
  }
}
