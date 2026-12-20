
var sectionHeight = function() {
  var total = $(window).height(),
      $section = $('section').css('height', 'auto');

  if ($section.outerHeight(true) < total) {
    var margin = $section.outerHeight(true) - $section.height();
    $section.height(total - margin - 20);
  } else {
    $section.css('height', 'auto');
  }
};

$(window).resize(sectionHeight);

$(function() {

  sectionHeight();
  $('img').on('load', sectionHeight);

  var $nav = $('nav').first();
  var $list = $nav.find('ul').first();
  var headings = $('section h1, section h2, section h3').toArray();

  if (!headings.length || !$list.length) return;

  var isChinese = /\/Chinese-page\.html$/i.test(location.pathname);

  $nav.addClass('chapter-nav').attr({
    id: 'chapter-nav',
    'aria-label': isChinese ? '章节目录' : 'Contents'
  });

  // Generate navigation links
  $list.empty();

  headings.forEach(function(heading, index) {
    var id = heading.id || 'section-' + (index + 1);
    heading.id = id;

    $('<li>')
      .addClass('tag-' + heading.nodeName.toLowerCase())
      .append(
        $('<a>')
          .attr('href', '#' + encodeURIComponent(id))
          .text($(heading).text())
      )
      .appendTo($list);
  });

  // Mobile navigation button
  var $toggle = $('<button>', {
    id: 'chapter-nav-toggle',
    type: 'button',
    text: isChinese ? '☰ 目录' : '☰ Contents',
    'aria-controls': 'chapter-nav',
    'aria-expanded': 'false'
  }).appendTo('body');

  function closeMenu() {
    $nav.removeClass('is-open');
    $toggle.attr('aria-expanded', 'false');
  }

  $toggle.on('click', function(event) {
    event.stopPropagation();

    var opened = !$nav.hasClass('is-open');

    $nav.toggleClass('is-open', opened);
    $toggle.attr('aria-expanded', String(opened));
  });

  $(document).on('click', function(event) {
    if (!$(event.target).closest(
      '#chapter-nav, #chapter-nav-toggle'
    ).length) {
      closeMenu();
    }
  });

  $(document).on('keydown', function(event) {
    if (event.key === 'Escape' && $nav.hasClass('is-open')) {
      closeMenu();
      $toggle.trigger('focus');
    }
  });

  // Language switching
  var $languageLinks = $('section a[href]').filter(function() {
    var path = new URL(this.href).pathname;

    return isChinese
      ? /\/index\.html$/i.test(path)
      : /\/Chinese-page\.html$/i.test(path);
  });

  var languageURL = null;

  if ($languageLinks.length) {
    languageURL = new URL($languageLinks.first().attr('href'), location.href);
    languageURL.hash = '';

    var $sideLanguage = $('<a>', {
      class: 'chapter-language',
      href: languageURL.href,
      text: isChinese ? 'English Ver.' : '中文版'
    }).appendTo($nav);
    
    $languageLinks.parent('p').hide();
    $languageLinks = $languageLinks.add($sideLanguage);
  }

  // Responsive scrolling offset
  function getOffset() {
    var header = document.querySelector('header');

    if (header && getComputedStyle(header).position === 'fixed') {
      return header.getBoundingClientRect().bottom +
        (window.innerWidth > 720 ? 49 : 16);
    }

    return 16;
  }

  // Set active section and update language links
  var lastActive = null;

  function setActive(index) {
    if (index === lastActive) return;

    lastActive = index;

    $list.children('li').removeClass('active');
    $list.find('a').removeAttr('aria-current');

    $list.children('li').eq(Math.max(index, 0))
      .addClass('active')
      .find('a')
      .attr('aria-current', 'location');

    if (languageURL) {
      var target = new URL(languageURL.href);

      if (index >= 0) {
        target.hash = headings[index].id;
      }

      $languageLinks.attr('href', target.href);
    }
  }

  // ScrollSpy
  function updateActive() {
    var index = -1;
    var threshold = getOffset() + 12;

    headings.forEach(function(heading, i) {
      if (heading.getBoundingClientRect().top <= threshold) {
        index = i;
      }
    });

    var atBottom = window.scrollY > 0 &&
      window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 3;

    if (atBottom) {
      index = headings.length - 1;
    }

    setActive(index);
  }

  // Scroll to selected chapter
  function scrollToChapter(id, smooth) {
    var target = document.getElementById(id);

    if (!target) return false;

    var top = Math.max(
      0,
      target.getBoundingClientRect().top +
      window.scrollY - getOffset()
    );

    var reduceMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    window.scrollTo({
      top: top,
      behavior: smooth && !reduceMotion ? 'smooth' : 'auto'
    });

    return true;
  }

  // Sidebar and mobile menu navigation
  $list.on('click', 'a', function(event) {

    if (event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey) return;

    var id = decodeURIComponent(
      $(this).attr('href').substring(1)
    );

    event.preventDefault();
    closeMenu();

    if (scrollToChapter(id, true)) {
      history.replaceState(
        history.state,
        '',
        '#' + encodeURIComponent(id)
      );
    }
  });

  // Update active item efficiently while scrolling
  var ticking = false;

  function requestUpdate() {
    if (!ticking) {
      requestAnimationFrame(function() {
        updateActive();
        ticking = false;
      });

      ticking = true;
    }
  }

  $(window).on('scroll', requestUpdate);

  $(window).on('resize', function() {
    closeMenu();
    requestUpdate();
  });

  // Restore section after language switching or opening a shared link
  function restoreAnchor() {
    if (location.hash.length > 1) {
      try {
        scrollToChapter(
          decodeURIComponent(location.hash.substring(1)),
          false
        );
      } catch (error) {
        // Ignore invalid URL fragments
      }
    }

    updateActive();
  }

  if (document.readyState === 'complete') {
    restoreAnchor();
  } else {
    window.addEventListener('load', restoreAnchor, { once: true });
  }

  window.addEventListener('hashchange', restoreAnchor);

  updateActive();

});
